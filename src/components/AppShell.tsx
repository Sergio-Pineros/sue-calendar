"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Disc3,
  Ellipsis,
  Headphones,
  LockKeyhole,
  Orbit,
  PenTool,
  Sun,
  X,
} from "lucide-react";
import { gregorianToSue } from "@/lib/sue-calendar";
import { useSueStore } from "./StoreProvider";
import { StudioProvider, useStudio, type Page } from "./studio/Studio";
import { Coro } from "./studio/Coro";
import { Workshop } from "./studio/Workshop";
import { Privacy } from "./studio/Privacy";
import { Ritual, ArchivePage, EntryPage } from "./studio/Journal";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <StudioProvider>
      <Shell>{children}</Shell>
    </StudioProvider>
  );
}
const labels: Record<Page, string> = {
  ritual: "Mi llama",
  work: "Taller",
  archive: "Cuaderno",
  entry: "Mi día",
  coro: "Coro",
  options: "Explorar Sué",
  privacy: "Privacidad y voz",
};
function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const { state, setViewYear } = useSueStore();
  const { panel, show, book, audio } = useStudio();
  const home = pathname === "/" || pathname === "/app";
  const year = pathname === "/year";
  if (pathname.startsWith("/onboarding"))
    return <div className="min-h-screen">{children}</div>;
  return (
    <div className="app-root studio-root">
      <header className="mast">
        <Link className="brand" href="/app">
          <Sun strokeWidth={2.1} />
          Sué
        </Link>
        <div className="studio-row">
          {year ? (
            <div className="chrome-year">
              <button
                aria-label="Año anterior"
                onClick={() => setViewYear(state.settings.viewYear - 1)}
              >
                ←
              </button>
              {state.settings.viewYear}
              <button
                aria-label="Año siguiente"
                onClick={() => setViewYear(state.settings.viewYear + 1)}
              >
                →
              </button>
            </div>
          ) : (
            <Link className="year-link" href="/year">
              Año {state.settings.viewYear}
              <ArrowUpRight size={16} />
            </Link>
          )}
          <button
            className="round"
            aria-label="Explorar Sué"
            onClick={() => show("options")}
          >
            <Ellipsis />
          </button>
        </div>
      </header>
      <main className={year ? "page-year" : home ? "studio-home" : "page"}>
        {children}
      </main>
      <nav className="dock" aria-label="Principal">
        <Link href="/app" aria-current={home ? "page" : undefined}>
          <Orbit />
          Hoy
        </Link>
        <button onClick={() => show("work")}>
          <PenTool />
          {book.timer && <i />}Taller
        </button>
        <button onClick={() => show("coro")}>
          {audio.playing ? <Disc3 className="spins" /> : <Headphones />}Coro
        </button>
        <button onClick={() => show("archive")}>
          <BookOpen />
          Cuaderno
        </button>
      </nav>
      {panel && <Sheet key={panel.page + panel.iso} />}
    </div>
  );
}
function Sheet() {
  const { panel, error, busy, vault, audio, close } = useStudio();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    const old = document.body.style.overflow;
    if (typeof el.showModal === "function") el.showModal();
    else el.setAttribute("open", "");
    document.body.style.overflow = "hidden";
    return () => {
      el.close?.();
      document.body.style.overflow = old;
    };
  }, []);
  if (!panel) return null;
  const { page, iso, moment } = panel;
  const available = vault || page === "options" || page === "coro";
  return (
    <dialog
      className="sheet"
      ref={dialog}
      aria-label={labels[page]}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet-body">
        <header>
          <span>{labels[page]}</span>
          <button
            disabled={busy}
            aria-label="Cerrar"
            className="round"
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        {error && (
          <p className="notice" role="alert">
            {error}
          </p>
        )}
        {available ? (
          <div className="sheet-content">
            {page === "ritual" && <Ritual iso={iso} initial={moment} />}
            {page === "archive" && <ArchivePage />}
            {page === "entry" && <EntryPage iso={iso} />}
            {page === "work" && <Workshop />}
            {page === "coro" && <Coro player={audio} />}
            {page === "privacy" && <Privacy />}
            {page === "options" && <Options />}
          </div>
        ) : (
          !error && <p>Abriendo tu cuaderno…</p>
        )}
      </div>
    </dialog>
  );
}
function Options() {
  const { show, today, close } = useStudio();
  const period = gregorianToSue(today).suePeriod ?? 1;
  return (
    <div>
      <p>
        En la espiral, hoy está arriba. Cada vuelta es una semana. Toca un día
        para abrir su agenda.
      </p>
      <button className="line-item" onClick={() => show("privacy")}>
        <LockKeyhole size={19} />
        Privacidad, copias y voz
        <ChevronRight />
      </button>
      {[
        ["/day?iso=" + today, "Agenda de hoy"],
        ["/period/" + period, "Este período"],
        ["/year", "Calendario anual"],
        ["/sprints", "Sprints"],
        ["/tune", "Afinador"],
        ["/reflect", "Reflexión"],
        ["/research", "Investigación"],
        ["/settings", "Ajustes del calendario"],
        ["/onboarding", "Guía inicial"],
      ].map(([href, name]) => (
        <Link key={href} href={href} className="line-item" onClick={close}>
          {name}
          <ChevronRight />
        </Link>
      ))}
    </div>
  );
}
