"use client";

import Link from "next/link";
import { useState } from "react";
import { Pagination, usePagination } from "./pagination";
import { QuizLibrary } from "./quiz-library";
import { Plus, ArrowUpRight, BookOpen, Radio, Trophy, Users, ArrowRight } from "lucide-react";
import { useResource, type Me } from "@/lib/client";
import { Card } from "./ui/card";
import { DashboardInsights } from "./dashboard-insights";

type DashboardData = {
  pagination: {
    attemptPage: number;
    gamePage: number;
    attemptTotal: number;
    gameTotal: number;
  } | null;
  quizzes: {
    id: string;
    title: string;
    description: string;
    published: boolean;
    _count: { questions: number };
  }[];
  attempts: {
    id: string;
    title: string;
    name: string;
    score: number | null;
    maxScore: number;
    finished: boolean;
    startedAt: string;
  }[];
  games: {
    id: string;
    title: string;
    pin: string;
    status: string;
    participants: number;
    createdAt: string;
  }[];
};

const gameLabels: Record<string, string> = {
  WAITING: "Poczekalnia",
  QUESTION: "W trakcie",
  RESULTS: "W trakcie",
  FINISHED: "Zakończona",
};

export function Dashboard({ me, view }: { me: Me; view: string }) {
  const [attemptPage, setAttemptPage] = useState(1);
  const [gamePage, setGamePage] = useState(1);
  const { data, error } = useResource<DashboardData>(
    view === "history"
      ? `history?attemptPage=${attemptPage}&gamePage=${gamePage}`
      : view === "quizzes"
        ? "dashboard?view=library"
        : "dashboard",
  );
  const attemptPages = usePagination(data?.attempts.length ?? 0);
  const gamePages = usePagination(data?.games.length ?? 0);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="loading">Ładujemy Twoje wyniki…</p>;
  const finished = data.attempts.filter((a) => a.finished);
  const average = finished.length
    ? Math.round(
        finished.reduce((sum, a) => sum + ((a.score || 0) / a.maxScore) * 100, 0) / finished.length,
      )
    : null;
  const teacher = me.role === "TEACHER";
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {view === "history" ? "TWOJE OSIĄGNIĘCIA" : "DOBRY MOMENT NA NAUKĘ"}
          </span>
          <h1>
            {view === "quizzes"
              ? "Moja biblioteka quizów"
              : view === "history"
                ? "Historia i wyniki"
                : `Cześć, ${me.name.split(" ")[0]}!`}
          </h1>
          <p className="muted">
            {teacher
              ? "Zainspiruj klasę. Resztą zajmiemy się razem."
              : "Kolejne odkrycie jest bliżej, niż myślisz."}
          </p>
        </div>
        <Link href={teacher ? "/quizzes/new" : "/join"} className="link-button">
          <Plus size={18} />
          {teacher ? "Utwórz quiz" : "Dołącz do quizu"}
        </Link>
      </div>
      {view === "dashboard" && (
        <>
          <div className="dashboard-banner">
            <div>
              <span className="pill">
                {teacher ? "TWOJA NASTĘPNA ŚWIETNA LEKCJA" : "GOTOWOŚĆ TO PIERWSZY KROK"}
              </span>
              <h2>{teacher ? "Daj wiedzy trochę energii." : "Masz kod? Dołącz do gry."}</h2>
              <p>
                {teacher
                  ? "Stwórz pytania, zaproś uczniów i odkrywajcie razem."
                  : "Dołącz do klasy i sprawdź, co już potrafisz."}
              </p>
              <Link href={teacher ? "/quizzes/new" : "/join"}>
                {teacher ? "Zacznij od nowego quizu" : "Wpisz kod rozgrywki"}{" "}
                <ArrowRight size={18} />
              </Link>
            </div>
            <div className="banner-symbol">{teacher ? "✦" : "?"}</div>
          </div>
          <div className="stat-grid">
            {[
              {
                label: teacher ? "Twoje quizy" : "Ukończone testy",
                value: teacher ? data.quizzes.length : finished.length,
                icon: BookOpen,
              },
              { label: "Sesje na żywo", value: data.games.length, icon: Radio },
              {
                label: "Średni wynik testów",
                value: average === null ? "—" : `${average}%`,
                icon: Trophy,
              },
              {
                label: teacher ? "Udziały w sesjach" : "Podejścia do testów",
                value: teacher
                  ? data.games.reduce((s, g) => s + g.participants, 0)
                  : data.attempts.length,
                icon: Users,
              },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label} className="stat-card">
                <Icon size={20} />
                <strong>{value}</strong>
                <span>{label}</span>
              </Card>
            ))}
          </div>
          <small className="muted">
            Podsumowanie obejmuje do 100 ostatnich quizów, sesji i podejść.
          </small>
          <DashboardInsights attempts={data.attempts} games={data.games} />
        </>
      )}
      {teacher && view !== "history" && (
        <QuizLibrary quizzes={data.quizzes} userId={me.id} compact={view === "dashboard"} />
      )}
      {view !== "quizzes" && (
        <>
          <section className="panel-section">
            <div className="section-row">
              <h2>Testy indywidualne</h2>
              <span className="muted">{finished.length} ukończonych na tej stronie</span>
            </div>
            {!data.attempts.length ? (
              <Card className="empty">
                <Trophy size={30} />
                <h3>Wyniki pojawią się tutaj</h3>
                <p>
                  {teacher
                    ? "Udostępnij test z poziomu wybranego quizu."
                    : "Otwórz link do testu otrzymany od nauczyciela."}
                </p>
              </Card>
            ) : (
              <Card className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Quiz</th>
                      <th>{teacher ? "Uczeń" : "Data"}</th>
                      <th>Wynik</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.attempts
                      .slice(attemptPages.offset, attemptPages.offset + attemptPages.size)
                      .map((a) => (
                        <tr key={a.id}>
                          <td>
                            <strong>{a.title}</strong>
                          </td>
                          <td>
                            {teacher ? a.name : new Date(a.startedAt).toLocaleDateString("pl-PL")}
                          </td>
                          <td>
                            {a.finished ? (
                              <div className="result-cell">
                                <span>
                                  {a.score} / {a.maxScore}
                                </span>
                                <div className="mini-bar">
                                  <i style={{ width: `${((a.score || 0) / a.maxScore) * 100}%` }} />
                                </div>
                              </div>
                            ) : (
                              <span className="badge">W trakcie</span>
                            )}
                          </td>
                          <td>
                            <Link href={`/attempt/${a.id}`}>
                              {a.finished ? "Wynik" : "Otwórz"} ↗
                            </Link>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </Card>
            )}
            <Pagination
              {...(data.pagination
                ? {
                    page: data.pagination.attemptPage,
                    pages: Math.max(1, Math.ceil(data.pagination.attemptTotal / 10)),
                    total: data.pagination.attemptTotal,
                    onChange: setAttemptPage,
                  }
                : attemptPages)}
              label="Strony wyników testów"
            />
          </section>
          <section className="panel-section">
            <h2>Rozgrywki na żywo</h2>
            {!data.games.length ? (
              <Card className="empty">
                <Radio size={30} />
                <h3>Jeszcze wszystko przed Tobą</h3>
                <p>
                  {teacher
                    ? "Uruchom pierwszą rozgrywkę z biblioteki quizów."
                    : "Dołącz do quizu kodem otrzymanym od nauczyciela."}
                </p>
              </Card>
            ) : (
              <div className="session-list">
                {data.games.slice(gamePages.offset, gamePages.offset + gamePages.size).map((g) => (
                  <Link href={`/live/${g.id}`} key={g.id} className="session-row">
                    <span className="feature-icon violet">
                      <Radio size={20} />
                    </span>
                    <div>
                      <strong>{g.title}</strong>
                      <small>
                        {new Date(g.createdAt).toLocaleDateString("pl-PL")} · {g.participants}{" "}
                        uczestników
                      </small>
                    </div>
                    <span className="badge">{gameLabels[g.status]}</span>
                    <ArrowUpRight size={18} />
                  </Link>
                ))}
              </div>
            )}
            <Pagination
              {...(data.pagination
                ? {
                    page: data.pagination.gamePage,
                    pages: Math.max(1, Math.ceil(data.pagination.gameTotal / 10)),
                    total: data.pagination.gameTotal,
                    onChange: setGamePage,
                  }
                : gamePages)}
              label="Strony rozgrywek"
            />
          </section>
        </>
      )}
    </>
  );
}
