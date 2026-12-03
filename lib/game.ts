import { database } from "./db";
import { AppError, type Actor, teacher, rateLimit } from "./security";
import { type Snapshot, publicQuestion, scoreTimedAnswer, selectionSchema } from "./validation";
import { z } from "zod";

export async function joinGame(user: Actor, pin: string) {
  await rateLimit(`join:${user.id}`, 15);
  if (user.role !== "STUDENT") throw new AppError("Dołącz z konta ucznia.", 403);
  return database().$transaction(async (tx) => {
    const [game] = await tx.$queryRaw<{ id: string; status: string }[]>`
      SELECT id, status::text FROM "Game" WHERE pin = ${pin} FOR UPDATE`;
    if (!game) throw new AppError("Nie znaleziono rozgrywki.", 404);
    if (game.status === "WAITING") {
      await tx.participant.createMany({
        data: [{ gameId: game.id, userId: user.id }],
        skipDuplicates: true,
      });
    } else {
      const existing = await tx.participant.findUnique({
        where: { gameId_userId: { gameId: game.id, userId: user.id } },
        select: { id: true },
      });
      if (!existing) throw new AppError("Rozgrywka już trwa. Dołączanie jest zamknięte.", 409);
    }
    return { id: game.id };
  });
}

type Room = {
  id: string;
  pin: string;
  ownerId: string;
  title: string;
  status: string;
  questionIndex: number;
  deadline: Date | null;
  question: Snapshot["questions"][number] | null;
  totalQuestions: number;
  maxScore: number;
  participants: {
    id: string;
    userId: string;
    name: string;
    selectedIds: string[] | null;
    points: number | null;
    total: number;
  }[];
};

export async function loadGame(id: string) {
  // Read one consistent snapshot, including only the question currently on screen.
  const [room] = await database().$queryRaw<Room[]>`
    SELECT g.id, g.pin, q."ownerId", g.status::text, g."questionIndex", g.deadline,
           COALESCE(NULLIF(g.snapshot->>'sessionName', ''), g.snapshot->>'title') AS title,
           CASE WHEN g."questionIndex" >= 0
                THEN g.snapshot->'questions'->(g."questionIndex") END AS question,
           jsonb_array_length(g.snapshot->'questions') AS "totalQuestions",
           (SELECT COALESCE(SUM((item->>'points')::int), 0)::float8
              FROM jsonb_array_elements(g.snapshot->'questions') AS item) AS "maxScore",
           COALESCE((
             SELECT jsonb_agg(jsonb_build_object(
               'id', p.id, 'userId', p."userId", 'name', u.name,
               'selectedIds', a."selectedIds", 'points', a.score,
               'total', (SELECT COALESCE(SUM(score), 0) FROM "LiveAnswer" WHERE "participantId" = p.id)
             ) ORDER BY p."joinedAt", p.id)
             FROM "Participant" p
             JOIN "User" u ON u.id = p."userId"
             LEFT JOIN "LiveAnswer" a ON a."participantId" = p.id AND a."questionIndex" = g."questionIndex"
             WHERE p."gameId" = g.id
           ), '[]'::jsonb) AS participants
    FROM "Game" g JOIN "Quiz" q ON q.id = g."quizId"
    WHERE g.id = ${id}`;
  return room ?? null;
}

export async function gameState(user: Actor, id: string) {
  return gameStateForUser(user, await loadGame(id));
}

export function gameStateForUser(user: Actor, game: Awaited<ReturnType<typeof loadGame>>) {
  if (!game) throw new AppError("Nie znaleziono rozgrywki.", 404);
  const host = game.ownerId === user.id && user.role === "TEACHER";
  const me = game.participants.find((p) => p.userId === user.id);
  if (!host && !me) throw new AppError("Nie masz dostępu do tej rozgrywki.", 403);
  const q = game.question;
  const answeredCount = game.participants.filter((p) => p.points !== null).length;
  const allAnswered = game.participants.length > 0 && answeredCount === game.participants.length;
  const status =
    game.status === "QUESTION" && (allAnswered || (game.deadline && game.deadline <= new Date()))
      ? "RESULTS"
      : game.status;
  return {
    id: game.id,
    pin: game.pin,
    title: game.title,
    allAnswered,
    host,
    status,
    questionIndex: game.questionIndex,
    totalQuestions: game.totalQuestions,
    deadline: game.deadline,
    serverTime: Date.now(),
    question: q ? publicQuestion(q) : null,
    correctIds:
      q && (status === "RESULTS" || status === "FINISHED")
        ? q.options.filter((o) => o.correct).map((o) => o.id)
        : [],
    answered: me?.points != null,
    myAnswer: me?.selectedIds ?? [],
    myPoints: me?.points ?? null,
    answeredCount,
    maxScore: game.maxScore,
    ranking: game.participants
      .map((p) => ({
        id: p.id,
        name: p.name,
        me: p.userId === user.id,
        score: p.total,
      }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
  };
}

export async function gameCommand(user: Actor, id: string, input: unknown) {
  const command = z
    .object({
      action: z.enum(["next", "finish", "answer"]),
      questionIndex: z.number().int().optional(),
      selectedIds: selectionSchema.optional(),
    })
    .strict()
    .parse(input);
  await rateLimit(`game:${user.id}`, 100);
  return database().$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Game" WHERE id=${id} FOR UPDATE`;
    const game = await tx.game.findUnique({
      where: { id },
      include: { quiz: { select: { ownerId: true } } },
    });
    if (!game) throw new AppError("Nie znaleziono rozgrywki.", 404);
    const now = new Date();
    const snapshot = game.snapshot as unknown as Snapshot;
    if (command.action === "answer") {
      const participant = await tx.participant.findUnique({
        where: { gameId_userId: { gameId: id, userId: user.id } },
      });
      if (!participant || user.role !== "STUDENT") throw new AppError("Brak uprawnień.", 403);
      if (
        game.status !== "QUESTION" ||
        !game.deadline ||
        !game.questionStartedAt ||
        now >= game.deadline ||
        command.questionIndex !== game.questionIndex
      )
        throw new AppError("Czas na odpowiedź upłynął.", 409);
      const q = snapshot.questions[game.questionIndex];
      const selected = command.selectedIds ?? [];
      if (
        selected.some((value) => !q.options.some((o) => o.id === value)) ||
        (q.type !== "MULTIPLE" && selected.length !== 1)
      )
        throw new AppError("Nieprawidłowa odpowiedź.");
      await tx.liveAnswer.create({
        data: {
          participantId: participant.id,
          questionIndex: game.questionIndex,
          selectedIds: selected,
          score: scoreTimedAnswer(
            q,
            selected,
            game.questionStartedAt.getTime(),
            now.getTime(),
            game.deadline.getTime(),
          ),
          answeredAt: now,
        },
      });
    } else {
      teacher(user);
      if (game.quiz.ownerId !== user.id) throw new AppError("Brak uprawnień.", 403);
      if (game.status === "FINISHED") throw new AppError("Rozgrywka jest zakończona.", 409);
      if (command.action === "finish")
        await tx.game.update({ where: { id }, data: { status: "FINISHED", finishedAt: now } });
      else {
        if (command.questionIndex !== undefined && command.questionIndex !== game.questionIndex)
          throw new AppError("Pytanie już się zmieniło. Poczekaj na odświeżenie.", 409);
        if (game.status === "QUESTION" && game.deadline && game.deadline > now) {
          const [participants, answers] = await Promise.all([
            tx.participant.count({ where: { gameId: id } }),
            tx.liveAnswer.count({
              where: { participant: { gameId: id }, questionIndex: game.questionIndex },
            }),
          ]);
          if (participants === 0 || answers !== participants)
            throw new AppError("Poczekaj, aż wszyscy odpowiedzą lub czas upłynie.", 409);
        }
        const index = game.questionIndex + 1;
        if (index === snapshot.questions.length)
          await tx.game.update({ where: { id }, data: { status: "FINISHED", finishedAt: now } });
        else
          await tx.game.update({
            where: { id },
            data: {
              status: "QUESTION",
              questionIndex: index,
              questionStartedAt: now,
              deadline: new Date(now.getTime() + snapshot.questions[index].seconds * 1000),
            },
          });
      }
    }
    return { ok: true };
  });
}
