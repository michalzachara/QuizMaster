"use client";

import { useState } from "react";
import { Button } from "./ui/button";

export function usePagination(total: number, size = 10, resetKey = "") {
  const [requested, setRequested] = useState({ key: resetKey, page: 1 });
  const pages = Math.max(1, Math.ceil(total / size));
  const page = requested.key === resetKey ? Math.min(requested.page, pages) : 1;
  return {
    page,
    pages,
    total,
    size,
    offset: (page - 1) * size,
    onChange: (next: number) =>
      setRequested({ key: resetKey, page: Math.max(1, Math.min(next, pages)) }),
  };
}

export function Pagination({
  page,
  pages,
  total,
  onChange,
  label,
}: {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
  label: string;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="pagination" aria-label={label}>
      <Button
        variant="outline"
        disabled={page === 1}
        onClick={() => onChange(1)}
        aria-label="Pierwsza strona"
      >
        «
      </Button>
      <Button variant="outline" disabled={page === 1} onClick={() => onChange(page - 1)}>
        Poprzednia
      </Button>
      <span role="status">
        Strona <strong>{page}</strong> z {pages} · {total} pozycji
      </span>
      <Button variant="outline" disabled={page === pages} onClick={() => onChange(page + 1)}>
        Następna
      </Button>
      <Button
        variant="outline"
        disabled={page === pages}
        onClick={() => onChange(pages)}
        aria-label="Ostatnia strona"
      >
        »
      </Button>
    </nav>
  );
}
