"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Radio } from "lucide-react";
import { api, type Me } from "@/lib/client";
import { parseJoinCode } from "@/lib/join-code";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";

export function Join({ me }: { me: Me }) {
  const [pin, setPin] = useState(() =>
    typeof window === "undefined"
      ? ""
      : parseJoinCode(new URLSearchParams(window.location.search).get("pin") || "") || "",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div className="join-wrap">
      <Card className="join-card">
        <span className="feature-icon violet">
          <Radio size={32} />
        </span>
        <span className="eyebrow">ZAGRAJMY RAZEM</span>
        <h1>
          Jeden kod.
          <br />
          Wspólna przygoda.
        </h1>
        <p className="muted">Wpisz 6-cyfrowy kod wyświetlony przez nauczyciela.</p>
        <form
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const g = await api<{ id: string }>("games/join", "POST", { pin });
              router.push(`/live/${g.id}`);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Input
            aria-label="Kod rozgrywki"
            className="pin-input"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            autoComplete="one-time-code"
            onPaste={(e) => {
              e.preventDefault();
              const code = parseJoinCode(e.clipboardData.getData("text"));
              if (code) {
                setPin(code);
                setError("");
              } else setError("Wklej sześciocyfrowy kod lub link do rozgrywki z kodem.");
            }}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
            required
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="primary-button" disabled={busy || me.role !== "STUDENT"}>
            {busy ? "Dołączamy…" : "Dołącz do rozgrywki"}
            <ArrowRight size={18} />
          </Button>
          {me.role !== "STUDENT" && (
            <p>To widok ucznia. Rozgrywkę nauczyciela uruchom z biblioteki quizów.</p>
          )}
        </form>
        <small>
          Uczestniczysz jako <strong>{me.name}</strong>.
        </small>
      </Card>
    </div>
  );
}
