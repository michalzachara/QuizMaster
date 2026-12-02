"use client";

import { useCallback, useEffect, useState } from "react";

export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`/api/v1/${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Nie udało się wykonać operacji.");
  return data as T;
}

export function useResource<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [dataPath, setDataPath] = useState(path);
  const [errorPath, setErrorPath] = useState(path);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!path) return;
    let active = true;
    api<T>(path)
      .then((d) => {
        if (active) {
          setData(d);
          setDataPath(path);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
          setErrorPath(path);
        }
      });
    return () => {
      active = false;
    };
  }, [path, version]);
  return { data: dataPath === path ? data : null, error: errorPath === path ? error : "", reload };
}

export type Me = { id: string; name: string; email: string; role: "TEACHER" | "STUDENT" };
