"use client";

import { useEffect, useId, useRef, useState } from "react";
import { copy } from "@/lib/copy";
import { daysBetween } from "@/lib/iso-date";
import { formatGregorianLong } from "@/lib/sue-calendar";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

const viewedKey = "sue:postcard:last-viewed";
const { lines } = copy.postcard;

export function DailyPostcard({ iso, welcome = false }: { iso: string; welcome?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef<number | null>(null);
  const [offset, setOffset] = useState(0);
  const title = useId();
  const reduced = usePrefersReducedMotion();
  const index = daysBetween("2026-12-27", iso);
  const quote = lines[((index % lines.length) + lines.length) % lines.length];

  useEffect(() => {
    const el = dialog.current;
    if (!el || !welcome) return;
    try {
      if (localStorage.getItem(viewedKey) === iso) return;
    } catch { /* Storage is optional. */ }
    el.showModal();
    return () => el.close();
  }, [iso, welcome]);

  function close() {
    if (welcome) {
      try { localStorage.setItem(viewedKey, iso); } catch { /* Private browsing */ }
    }
    dialog.current?.close();
    start.current = null;
    setOffset(0);
  }

  return (
    <>
      <button type="button" className="postcard-link" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>
        {copy.postcard.open}
      </button>
      <dialog className="daily-postcard" ref={dialog} aria-labelledby={title}
        onCancel={(e) => { e.preventDefault(); close(); }}
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <article
          style={{
            transform: reduced ? undefined : `translateX(${offset}px) rotate(${offset / 24}deg)`,
            transition: offset || reduced ? "none" : undefined,
          }}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest("button")) return;
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (start.current !== null && e.isPrimary) setOffset(e.clientX - start.current);
          }}
          onPointerCancel={() => { start.current = null; setOffset(0); }}
          onPointerUp={(e) => {
            if (start.current === null || !e.isPrimary) return;
            const dx = e.clientX - start.current;
            start.current = null;
            if (Math.abs(dx) < 62) { setOffset(0); return; }
            if (reduced) { close(); return; }
            const animation = e.currentTarget.animate([
              { transform: `translateX(${dx}px) rotate(${dx / 24}deg)` },
              { transform: `translateX(${Math.sign(dx) * 115}vw) rotate(${Math.sign(dx) * 16}deg)`, opacity: 0 },
            ], { duration: 220, easing: "ease-in", fill: "forwards" });
            animation.onfinish = () => { close(); animation.cancel(); };
          }}
        >
          <div className="postcard-print" aria-hidden="true" />
          <div className="postcard-note">
            <time dateTime={iso}>{formatGregorianLong(iso)}</time>
            <p id={title}>{quote}</p>
            <button type="button" onClick={close}>{welcome ? copy.postcard.today : copy.focus.close}</button>
            <small>{copy.postcard.swipe}</small>
          </div>
        </article>
      </dialog>
    </>
  );
}
