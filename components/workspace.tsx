"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  BookOpen,
  History,
  Settings,
  LogOut,
  Zap,
  Radio,
  Plus,
} from "lucide-react";
import type { Me } from "@/lib/client";
import { ThemeSwitch } from "./providers";

import { Button } from "./ui/button";

function LoadingView() {
  return (
    <p className="loading" role="status">
      Ładowanie widoku…
    </p>
  );
}

const AuthScreen = dynamic(() => import("./auth-screen").then((module) => module.AuthScreen), {
  loading: LoadingView,
});
const Dashboard = dynamic(() => import("./workspace-panels").then((module) => module.Dashboard), {
  loading: LoadingView,
});
const Join = dynamic(() => import("./workspace-panels").then((module) => module.Join), {
  loading: LoadingView,
});
const Profile = dynamic(() => import("./workspace-panels").then((module) => module.Profile), {
  loading: LoadingView,
});
const QuizEditor = dynamic(() => import("./quiz-editor").then((module) => module.QuizEditor), {
  loading: LoadingView,
});
const QuizDetails = dynamic(() => import("./quiz-editor").then((module) => module.QuizDetails), {
  loading: LoadingView,
});
const Assignment = dynamic(() => import("./play").then((module) => module.Assignment), {
  loading: LoadingView,
});
const Attempt = dynamic(() => import("./play").then((module) => module.Attempt), {
  loading: LoadingView,
});
const LiveGame = dynamic(() => import("./play").then((module) => module.LiveGame), {
  loading: LoadingView,
});

export function Workspace({ me }: { me: Me | null }) {
  const path = usePathname();
  if (path === "/login" || path === "/register")
    return <AuthScreen key={path} register={path === "/register"} />;
  if (!me) return <LoginGate path={path} />;
  return <AuthenticatedWorkspace key={path} path={path} me={me} />;
}

function LoginGate({ path }: { path: string }) {
  const query = useSearchParams().toString();
  return (
    <main className="gate">
      <span className="brand-icon">
        <Zap />
      </span>
      <h1>Twoja przestrzeń do nauki</h1>
      <p>Zaloguj się, aby kontynuować.</p>
      <Link
        className="link-button"
        href={`/login?next=${encodeURIComponent(query ? path + "?" + query : path)}`}
      >
        Zaloguj się
      </Link>
      <Link href="/register">Nie masz konta? Zarejestruj się</Link>
    </main>
  );
}

function AuthenticatedWorkspace({ path, me }: { path: string; me: Me }) {
  const router = useRouter();
  const segments = path.split("/").filter(Boolean);
  let content: React.ReactNode;
  if (
    segments[0] === "dashboard" ||
    (segments[0] === "quizzes" && !segments[1]) ||
    segments[0] === "history"
  )
    content = <Dashboard me={me} view={segments[0]} />;
  else if (segments[0] === "quizzes" && me.role === "TEACHER")
    content =
      segments[1] === "new" || segments[2] === "edit" ? (
        <QuizEditor id={segments[1] === "new" ? undefined : segments[1]} />
      ) : (
        <QuizDetails id={segments[1]} />
      );
  else if (segments[0] === "join") content = <Join me={me} />;
  else if (segments[0] === "settings")
    content = <Profile me={me} reload={() => router.refresh()} />;
  else if (segments[0] === "test" && segments[1]) content = <Assignment id={segments[1]} />;
  else if (segments[0] === "attempt" && segments[1]) content = <Attempt id={segments[1]} />;
  else if (segments[0] === "live" && segments[1]) content = <LiveGame id={segments[1]} />;
  else
    content = (
      <div className="empty">
        <h1>Nie znaleziono strony lub brak uprawnień.</h1>
        <Link href="/dashboard">Wróć do panelu</Link>
      </div>
    );
  const links = [
    { href: "/dashboard", label: "Mój panel", short: "Panel", icon: LayoutDashboard },
    ...(me.role === "TEACHER"
      ? [{ href: "/quizzes", label: "Moje quizy", short: "Quizy", icon: BookOpen }]
      : [{ href: "/join", label: "Dołącz do quizu", short: "Dołącz", icon: Radio }]),
    { href: "/history", label: "Historia i wyniki", short: "Historia", icon: History },
    { href: "/settings", label: "Ustawienia", short: "Ustawienia", icon: Settings },
  ];
  return (
    <div className="workspace">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-icon">
            <Zap />
          </span>
          QuizMaster<span className="brand-dot">.</span>
        </Link>
        <span className="sidebar-label">TWOJA PRZESTRZEŃ</span>
        <nav>
          {links.map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href} className={path.startsWith(href) ? "active" : ""}>
              <Icon size={20} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-tip">
          <span>✦</span>
          <strong>Mały krok. Duży postęp.</strong>
          <p>Każde pytanie to okazja, żeby odkryć coś nowego.</p>
        </div>
        <div className="sidebar-bottom">
          <ThemeSwitch />
          <Button variant="ghost" onClick={() => signOut({ callbackUrl: "/" })}>
            <LogOut size={17} /> Wyloguj
          </Button>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-top">
          <span>{me.role === "TEACHER" ? "Przestrzeń nauczyciela" : "Przestrzeń ucznia"}</span>
          <div className="header-actions">
            <Link href="/settings" className="header-settings" aria-label="Ustawienia konta">
              <Settings size={21} />
            </Link>
            <div className="user-chip">
              <span className="avatar">{me.name.slice(0, 2).toUpperCase()}</span>
              <div>
                <strong>{me.name}</strong>
                <small>{me.role === "TEACHER" ? "Nauczyciel" : "Uczeń"}</small>
              </div>
            </div>
            <div className="header-theme">
              <ThemeSwitch />
            </div>
          </div>
        </header>
        <main className="workspace-content">{content}</main>
        <footer className="workspace-footer">
          QuizMaster · Z ciekawości rodzi się wiedza.
          <Link href={me.role === "TEACHER" ? "/quizzes/new" : "/join"}>
            <Plus size={14} />
            {me.role === "TEACHER" ? "Nowy quiz" : "Dołącz do quizu"}
          </Link>
        </footer>
        <nav className="mobile-nav" aria-label="Nawigacja panelu">
          {links.map(({ href, label, short, icon: Icon }) => (
            <Link
              href={href}
              key={href}
              aria-label={label}
              aria-current={
                path === href ? "page" : path.startsWith(href + "/") ? "location" : undefined
              }
            >
              <Icon size={20} aria-hidden="true" />
              <span>{short}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
