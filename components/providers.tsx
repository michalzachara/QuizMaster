"use client";

import { ThemeProvider, useTheme } from "next-themes";
import { Sun, Moon, Sparkles } from "lucide-react";
import { Notifications } from "./notifications";
import { useEffect, useId, useRef, useState } from "react";
import { playSound, unlockSound, usePreferences } from "@/lib/preferences";

export function Providers({ children }: { children: React.ReactNode }) {
  const [prefs] = usePreferences();
  useEffect(() => {
    document.documentElement.dataset.motion = prefs.animations ? "on" : "off";
    document.documentElement.dataset.largeText = String(prefs.largeText);
    document.documentElement.dataset.compact = String(prefs.compact);
  }, [prefs.animations, prefs.largeText, prefs.compact]);
  useEffect(() => {
    const click = (event: MouseEvent) => {
      unlockSound();
      if (
        event.target instanceof Element &&
        event.target.closest("button:not(:disabled), a, input[type=radio], input[type=checkbox]")
      )
        playSound("click");
    };
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      themes={["light", "dark", "neon"]}
      value={{ light: "light", dark: "dark", neon: "neon", violet: "light" }}
      enableSystem={false}
    >
      <Notifications>
        <ThemeMigration />
        {children}
      </Notifications>
    </ThemeProvider>
  );
}

function ThemeMigration() {
  const { theme, setTheme } = useTheme();
  useEffect(() => {
    if (theme === "violet") setTheme("light");
  }, [theme, setTheme]);
  return null;
}

const themes = [
  { id: "light", label: "Biały", Icon: Sun },
  { id: "dark", label: "Ciemny", Icon: Moon },
  { id: "neon", label: "Neon", Icon: Sparkles },
] as const;

export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const menuId = useId();
  const picker = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!picker.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  return (
    <div
      className="theme-picker"
      ref={picker}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (open && event.key === "Escape") close();
      }}
    >
      <button
        ref={trigger}
        className="theme-trigger"
        type="button"
        aria-label="Wybierz motyw"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={(event) => {
          setAlignRight(event.currentTarget.getBoundingClientRect().left > window.innerWidth / 2);
          setOpen(!open);
        }}
      >
        {themes.map(({ id, Icon }) => (
          <Icon key={id} data-theme={id} size={20} aria-hidden="true" />
        ))}
      </button>
      <div
        id={menuId}
        className="theme-switch"
        data-open={open}
        data-align-right={alignRight}
        role="group"
        aria-label="Motyw"
      >
        {themes.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={`Motyw ${label.toLowerCase()}`}
            suppressHydrationWarning
            aria-pressed={theme === id}
            onClick={() => {
              setTheme(id);
              if (open) close();
            }}
          >
            <Icon size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
