"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { StudioProvider, useStudio, type Page } from "./studio/Studio";
import { Privacy } from "./studio/Privacy";
import { Ritual, EntryPage } from "./studio/Journal";
import { Ink, DockOutline, TabName } from "./studio/Ink";

const tabs = [
  { href: "/app", label: "Today", icon: "flame" },
  { href: "/journal", label: "Journal", icon: "book" },
  { href: "/vibes", label: "Vibes", icon: "headphones" },
] as const;

const labels: Record<Page, string> = {
  ritual: "My flame",
  memory: "My day",
  entry: "Journal",
  privacy: "Settings",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <StudioProvider>
      <Shell>{children}</Shell>
    </StudioProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname().replace(/\/$/, "") || "/app";
  const { panel, show, audio, vault, error, busy } = useStudio();
  const tab = tabs.find((item) => item.href === path);
  const waiting = !vault && (path === "/app" || path === "/journal");
  return (
    <div className="app-root studio-root">
      <header className="mast">
        <Link className="brand" href="/app" aria-label="Sué home">
          <Ink name="sun" size={34} />
          Sué
        </Link>
        <button
          disabled={busy}
          className="settings-link"
          aria-label="Settings"
          onClick={() => show("privacy")}
        >
          <Ink name="settings" size={28} />
        </button>
      </header>
      <main
        className={
          tab ? "studio-page" : path === "/year" ? "page-year" : "page"
        }
      >
        {!panel && error && <p role="alert">{error}</p>}
        {waiting
          ? !error && (
              <p role="status" className="center">
                Opening your journal…
              </p>
            )
          : children}
      </main>
      <nav className="ink-dock" aria-label="Main navigation">
        <DockOutline />
        {tabs.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === path ? "page" : undefined}
            className={
              href === "/vibes" && audio.playing ? "listening" : undefined
            }
          >
            <Ink name={icon} size={33} />
            <TabName label={label} />
          </Link>
        ))}
      </nav>
      {panel && <Sheet key={panel.page + panel.iso} />}
    </div>
  );
}

function Sheet() {
  const { panel, error, busy, vault, close } = useStudio();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    const old = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  if (!panel) return null;
  const { page, iso, moment } = panel;
  return (
    <dialog
      className="sheet"
      ref={dialog}
      aria-label={labels[page]}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="sheet-body">
        <header>
          <span>{labels[page]}</span>
          <button
            disabled={busy}
            aria-label="Close"
            className="round"
            onClick={close}
          >
            <Ink name="close" />
          </button>
        </header>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        {vault ? (
          <div className="sheet-content">
            {(page === "ritual" || page === "memory") && (
              <Ritual
                iso={iso}
                initial={moment}
                memoryOnly={page === "memory"}
              />
            )}
            {page === "entry" && <EntryPage iso={iso} />}
            {page === "privacy" && <Privacy />}
          </div>
        ) : (
          !error && <p>Opening your journal…</p>
        )}
      </div>
    </dialog>
  );
}
