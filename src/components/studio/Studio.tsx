"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { useLocalDateISO } from "@/hooks/useLocalDateISO";
import { Vault } from "@/lib/studio/vault";
import { fresh, type Book, type Moment } from "@/lib/studio/model";
import { useCoro } from "./Coro";

export type Page = "ritual" | "memory" | "privacy" | "entry";
type Panel = { page: Page; iso: string; moment: Moment };
export function tap() {
  if (Capacitor.isNativePlatform())
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
}
function useBook() {
  const today = useLocalDateISO();
  const [book, setBook] = useState<Book>(fresh);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [vault, setVault] = useState<Vault | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const [model, setModel] = useState<File | null>(null);
  const audio = useCoro(book.timer?.until);
  // Keep a manual choice when the user switches tabs, until the next time window.
  const [selectedMoment, setSelectedMoment] = useState<{
    window: string;
    moment: Moment;
  }>();
  const [journalDate, setJournalDate] = useState<string>();
  useEffect(() => {
    let disposed = false,
      opened: Vault | undefined;
    Vault.connect()
      .then(({ book, vault }) => {
        if (disposed) {
          vault.close();
          return;
        }
        opened = vault;
        setBook(book);
        setVault(vault);
      })
      .catch(() => {
        if (!disposed)
          setError(
            "Couldn't open your journal. Check your storage and reopen Sué.",
          );
      });
    return () => {
      disposed = true;
      opened?.close();
    };
  }, []);
  async function save(
    next: Book,
    photos: Record<string, string | null> = {},
    replace = false,
  ) {
    if (!vault || writing.current) return false;
    writing.current = true;
    setBusy(true);
    setError("");
    try {
      await vault.save(next, photos, replace);
      setBook(next);
      tap();
      return true;
    } catch {
      setError(
        "Couldn't save. Check free space or reload if Sué is open in another window.",
      );
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }
  function show(page: Page, iso = today, moment: Moment = "am") {
    if (writing.current) return;
    setPanel({ page, iso, moment });
    if (vault) setError("");
  }
  function close() {
    if (!writing.current) setPanel(null);
  }
  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;
    const handler = App.addListener("backButton", ({ canGoBack }) => {
      if (panel) {
        close();
        return;
      }
      if (document.querySelector(".day-sheet")) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return;
      }
      if (canGoBack) history.back();
      else void App.minimizeApp();
    });
    return () => {
      void handler.then((h) => h.remove());
    };
  }, [panel]);
  return {
    book,
    today,
    panel,
    vault,
    error,
    busy,
    save,
    show,
    close,
    audio,
    model,
    setModel,
    selectedMoment,
    setSelectedMoment,
    journalDate,
    setJournalDate,
  };
}
const Context = createContext<ReturnType<typeof useBook> | null>(null);
export function useStudio() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Missing StudioProvider");
  return ctx;
}
export function StudioProvider({ children }: { children: ReactNode }) {
  const value = useBook();
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
