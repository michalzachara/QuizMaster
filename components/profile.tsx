"use client";

import { useState } from "react";
import { api, type Me } from "@/lib/client";
import { logout } from "@/lib/logout";
import { PreferencesPanel } from "./preferences-panel";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Input } from "./ui/input";

export function Profile({ me, reload }: { me: Me; reload: () => void }) {
  const [name, setName] = useState(me.name),
    [password, setPassword] = useState(""),
    [currentPassword, setCurrent] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    setMessage("");
    try {
      await api("me", "PUT", { name, ...(password ? { password, currentPassword } : {}) });
      if (password) {
        await logout("/login");
        return;
      }
      setMessage("Zapisano zmiany.");
      reload();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">PO TWOJEMU</span>
          <h1>Ustawienia konta</h1>
          <p className="muted">Twoje dane i bezpieczeństwo w jednym miejscu.</p>
        </div>
      </div>
      <PreferencesPanel />
      <div className="settings-grid">
        <Card>
          <h2>Twój profil</h2>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <label>
              Imię i nazwisko
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={60}
                required
              />
            </label>
            <label>
              E-mail
              <Input value={me.email} disabled />
            </label>
            <p>
              <span className="badge">{me.role === "TEACHER" ? "Nauczyciel" : "Uczeń"}</span>
            </p>
            <h3>Zmiana hasła</h3>
            <label>
              Obecne hasło
              <Input
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrent(e.target.value)}
              />
            </label>
            <label>
              Nowe hasło
              <Input
                type="password"
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <small>
                Pozostaw puste, jeśli nie zmieniasz hasła. Zmiana hasła wyloguje wszystkie sesje.
              </small>
            </label>
            <Button type="submit" disabled={busy} className="primary-button">
              Zapisz zmiany
            </Button>
          </form>
        </Card>
        <Card>
          <h2>Twoje konto</h2>
          <p className="muted">
            Typ konta został wybrany podczas rejestracji. Nauczyciel zarządza swoimi quizami, a
            uczeń ma dostęp do własnych wyników.
          </p>
          <Button variant="outline" onClick={() => logout()}>
            Wyloguj się
          </Button>
        </Card>
      </div>
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </>
  );
}
