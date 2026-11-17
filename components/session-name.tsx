"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useNotification } from "./notifications";

export function SessionName({
  endpoint,
  current,
  onSaved,
}: {
  endpoint: string;
  current: string;
  onSaved?: (name: string) => void;
}) {
  const [name, setName] = useState(current);
  const [busy, setBusy] = useState(false);
  const notify = useNotification();
  return (
    <form
      className="session-name-form"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          const result = await api<{ title: string }>(endpoint, "PUT", { sessionName: name });
          onSaved?.(result.title);
          notify({
            kind: "success",
            title: "Nazwa zapisana",
            message: "Nowa nazwa pojawi się również w historii i wynikach uczniów.",
          });
        } catch (error) {
          notify({
            kind: "error",
            title: "Nie udało się zapisać nazwy",
            message: (error as Error).message,
          });
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        Nazwa testu / klasa
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          placeholder="Np. Klasa 2B — biologia"
        />
      </label>
      <Button variant="outline" disabled={busy} type="submit">
        {busy ? "Zapisywanie…" : "Zapisz nazwę"}
      </Button>
    </form>
  );
}
