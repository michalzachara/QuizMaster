import { Prisma } from "@/generated/prisma/client";
import { database } from "./db";
import type { Actor } from "./security";

type AttemptSummary = {
  id: string;
  title: string;
  name: string;
  score: number | null;
  maxScore: number;
  finished: boolean;
  startedAt: Date;
};

type GameSummary = {
  id: string;
  pin: string;
  title: string;
  status: string;
  createdAt: Date;
  participants: number;
};

export function attemptSummaries(user: Actor, limit: number, offset: number) {
  const visibleToUser =
    user.role === "TEACHER"
      ? Prisma.sql`EXISTS (SELECT 1 FROM "Quiz" q WHERE q.id = s."quizId" AND q."ownerId" = ${user.id})`
      : Prisma.sql`a."userId" = ${user.id}`;

  return database().$queryRaw<AttemptSummary[]>`
    SELECT a.id, u.name, a."startedAt", a."maxScore",
           COALESCE(NULLIF(s.snapshot->>'sessionName', ''), s.snapshot->>'title') AS title,
           result.finished, CASE WHEN result.finished THEN a.score END AS score
    FROM "Attempt" a
    JOIN "Assignment" s ON s.id = a."assignmentId"
    JOIN "User" u ON u.id = a."userId"
    CROSS JOIN LATERAL (
      SELECT a."finishedAt" IS NOT NULL OR a.deadline <= (now() AT TIME ZONE 'UTC') AS finished
    ) result
    WHERE ${visibleToUser}
    ORDER BY a."startedAt" DESC, a.id DESC
    LIMIT ${limit} OFFSET ${offset}`;
}

export function gameSummaries(user: Actor, limit: number, offset: number) {
  const visibleToUser =
    user.role === "TEACHER"
      ? Prisma.sql`EXISTS (SELECT 1 FROM "Quiz" q WHERE q.id = g."quizId" AND q."ownerId" = ${user.id})`
      : Prisma.sql`EXISTS (SELECT 1 FROM "Participant" p WHERE p."gameId" = g.id AND p."userId" = ${user.id})`;

  return database().$queryRaw<GameSummary[]>`
    SELECT g.id, g.pin, g.status::text, g."createdAt",
           COALESCE(NULLIF(g.snapshot->>'sessionName', ''), g.snapshot->>'title') AS title,
           (SELECT count(*)::int FROM "Participant" p WHERE p."gameId" = g.id) AS participants
    FROM "Game" g
    WHERE ${visibleToUser}
    ORDER BY g."createdAt" DESC, g.id DESC
    LIMIT ${limit} OFFSET ${offset}`;
}
