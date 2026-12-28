"use client";

import { useRef, useState } from "react";
import { useSueStore } from "./StoreProvider";
import { themeMeta } from "@/lib/themes";
import { copy } from "@/lib/copy";
import { haptic } from "@/lib/haptic";

export function DaylightDial() {
  const { state, setTheme } = useSueStore();
  const theme = state.settings.theme;
  const scheme = themeMeta(theme).scheme;
  const dark = scheme === "dark" || (scheme === "system" &&
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const start = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);
  const suppressClick = useRef(false);
  const progress = Math.max(0, Math.min(1, Number(dark) + drag / 52));

  function toggle() {
    setTheme(dark ? "pearl-light" : "night-ritual");
    haptic();
  }

  return (
    <button
      type="button" className="daylight-dial" role="switch"
      aria-checked={dark} aria-label={copy.postcard.night}
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0) return;
        start.current = e.clientX;
        suppressClick.current = false;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (start.current !== null && e.isPrimary) setDrag(e.clientX - start.current);
      }}
      onPointerUp={(e) => {
        if (start.current === null || !e.isPrimary) return;
        const dx = e.clientX - start.current;
        suppressClick.current = Math.abs(dx) > 6;
        if (Math.abs(dx) > 18 && (dx > 0) !== dark) toggle();
        start.current = null;
        setDrag(0);
      }}
      onPointerCancel={() => { start.current = null; setDrag(0); }}
      onClick={(e) => {
        if (!suppressClick.current || e.detail === 0) toggle();
        suppressClick.current = false;
      }}
    >
      <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 20 - 120} 27 27)`}
            d="M27 4v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
            opacity={i === Math.round(progress * 12) ? 1 : 0.32} />
        ))}
        <g style={{ transform: `rotate(${progress * 240 - 120}deg)`, transition: drag ? "none" : undefined }}>
          <circle cx="27" cy="11" r="2" fill="var(--brass)" />
        </g>
        <circle cx="27" cy="27" r="10" fill={dark ? "#f1e1bd" : "#d79742"} />
        <circle cx={49 - progress * 18} cy="23" r={progress * 9.5} fill="var(--card)" />
      </svg>
    </button>
  );
}
