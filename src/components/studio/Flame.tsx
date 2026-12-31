"use client";
import { useId, useRef, type PointerEvent } from "react";
import { tap } from "./Studio";

export function Flame({ value, unset }: { value: number; unset?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const y = 225 - value * 2.22;
  const shape =
    "M95 222C45 225 10 187 22 142C26 124 43 111 42 82Q57 92 60 115C77 89 51 55 107 9C96 48 146 72 128 119Q149 106 147 81C192 151 172 217 95 222Z";
  return (
    <svg viewBox="0 0 190 236" className="flame-art" aria-hidden="true">
      <defs>
        <clipPath id={id + "clip"}>
          <path d={shape} />
        </clipPath>
        <clipPath id={id + "waterline"}>
          <path d="M0 0 Q48 -9 95 0 T190 0 V240 H0Z" />
        </clipPath>
        <linearGradient id={id + "sun"} x1="0.2" y1="1" x2=".7" y2="0">
          <stop stopColor="#f84516" />
          <stop offset=".47" stopColor="#ff7224" />
          <stop offset="1" stopColor="#ffbd45" />
        </linearGradient>
        <linearGradient id={id + "fire"} x1=".5" y1=".1" x2=".5" y2="1">
          <stop stopColor="#ffb125" />
          <stop offset="1" stopColor="#fff2a7" />
        </linearGradient>
      </defs>
      <path
        d={shape}
        fill={unset ? "url(#" + id + "sun)" : "currentColor"}
        opacity={unset ? ".32" : ".07"}
      />
      <g clipPath={"url(#" + id + "clip)"}>
        <g style={{ transform: "translateY(" + y + "px)" }}>
          <path
            fill={"url(#" + id + "sun)"}
            d="M0 0 Q48 -9 95 0 T190 0 V240 H0Z"
          />
          <path
            fill="#ff3e13"
            opacity=".18"
            d="M0 0 Q55 21 95 3 T190 7 V240 H0Z"
          />
          <g clipPath={"url(#" + id + "waterline)"}>
            <path
              fill={"url(#" + id + "fire)"}
              d="M93 225 C37 176 101 140 85 81 C149 134 95 144 126 162 Q140 150 139 134 Q164 213 93 225Z"
              transform={"translate(0 " + -y * 0.83 + ")"}
            />
          </g>
        </g>
      </g>
      <path
        d={shape}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
        opacity=".88"
      />
      <g
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.45"
        opacity=".8"
      >
        <path d="M46 90q4 22-14 42m38-42Q67 54 101 19M29 187Q51 227 98 219M155 102q24 57-1 88" />
        <path
          strokeWidth="1.8"
          d="M30 156l7-12m-7 22 9-16m-7 24 6-11m109 23 13-23m-7 7 6-12m-17 35 7-13"
        />
      </g>
      <path
        fill="#382319"
        d="M97 190C86 179 62 169 70 151Q78 136 94 151C107 129 131 141 120 162C114 173 104 181 97 190Z"
      />
    </svg>
  );
}
export function flameDescription(value: number) {
  if (value === 0) return "Unlit";
  if (value === 100) return "Full flame";
  if (value < 25) return "Ember";
  if (value < 45) return "Small flame";
  if (value < 65) return "Steady flame";
  return value < 85 ? "Bright flame" : "High flame";
}

export function Meter({
  value,
  change,
  unset,
  commit,
  cancel,
  disabled,
}: {
  value: number;
  change: (v: number) => void;
  unset?: boolean;
  disabled?: boolean;
  commit?: (value: number) => void;
  cancel?: () => void;
}) {
  const dragging = useRef<number | null>(null);
  function adjust(v: number) {
    v = Math.max(0, Math.min(100, Math.round(v)));
    if (Math.floor(value / 10) !== Math.floor(v / 10)) tap();
    change(v);
    return v;
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (dragging.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    return adjust((0.95 - (e.clientY - r.top) / r.height) * 110);
  }
  return (
    <div className="meter">
      <div
        className="flame-gesture"
        role="slider"
        aria-label="Energy"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-valuetext={unset ? "Not set" : flameDescription(value)}
        aria-disabled={disabled}
        aria-orientation="vertical"
        tabIndex={0}
        onKeyDown={(e) => {
          const targets: Record<string, number> = {
            ArrowUp: value + 5,
            ArrowRight: value + 5,
            ArrowDown: value - 5,
            ArrowLeft: value - 5,
            Home: 0,
            End: 100,
          };
          if (Object.hasOwn(targets, e.key)) {
            e.preventDefault();
            if (!disabled) {
              const v = adjust(targets[e.key]);
              commit?.(v);
            }
          }
        }}
        onPointerDown={(e) => {
          if (disabled || !e.isPrimary || e.button !== 0) return;
          dragging.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onPointerUp={(e) => {
          if (dragging.current !== e.pointerId) return;
          const v = move(e);
          dragging.current = null;
          if (v !== undefined) commit?.(v);
        }}
        onLostPointerCapture={() => {
          if (dragging.current !== null) cancel?.();
          dragging.current = null;
        }}
      >
        <Flame value={value} unset={unset} />
      </div>
    </div>
  );
}
