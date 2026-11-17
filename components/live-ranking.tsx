"use client";

import { Trophy } from "lucide-react";
import { Card } from "./ui/card";
import { Pagination, usePagination } from "./pagination";

export type RankingEntry = { id: string; name: string; me: boolean; score: number };

export function LiveRanking({
  ranking,
  maxScore,
  finished,
}: {
  ranking: RankingEntry[];
  maxScore: number;
  finished: boolean;
}) {
  const pagination = usePagination(ranking.length, 10);
  const ownIndex = ranking.findIndex((player) => player.me);
  const place = (index: number) =>
    ranking.findIndex((player) => player.score === ranking[index].score) + 1;
  return (
    <Card className="ranking results-board">
      <div className="section-row">
        <h2>
          <Trophy size={22} />
          {finished ? "Wyniki końcowe" : "Tablica wyników"}
        </h2>
        <span className="badge">{ranking.length} uczestników</span>
      </div>
      {ownIndex >= 0 && (
        <p className="ranking-own">
          Twoje miejsce: <strong>{place(ownIndex)}</strong> · {ranking[ownIndex].score} pkt
        </p>
      )}
      <p className="muted">
        {finished
          ? "Ostateczna punktacja rozgrywki."
          : "Punkty aktualizują się po zapisaniu odpowiedzi."}{" "}
        Równa liczba punktów oznacza wspólne miejsce.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th scope="col">Miejsce</th>
              <th scope="col">Uczestnik</th>
              <th scope="col">Punkty</th>
              <th scope="col">Wynik</th>
            </tr>
          </thead>
          <tbody>
            {ranking
              .slice(pagination.offset, pagination.offset + pagination.size)
              .map((player, index) => (
                <tr key={player.id} className={player.me ? "is-me" : ""}>
                  <td>
                    <span className="rank-position">{place(pagination.offset + index)}</span>
                  </td>
                  <th scope="row">
                    {player.name}
                    {player.me && <span className="badge">Ty</span>}
                  </th>
                  <td>
                    <strong>{player.score.toLocaleString("pl-PL")}</strong> pkt
                  </td>
                  <td>
                    <div className="result-meter">
                      <span>{maxScore ? Math.round((player.score / maxScore) * 100) : 0}%</span>
                      <progress
                        value={player.score}
                        max={maxScore || 1}
                        aria-label={`Wynik: ${player.name}`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      {!ranking.length && <p className="empty">Brak uczestników.</p>}
      <Pagination {...pagination} label="Strony rankingu" />
    </Card>
  );
}
