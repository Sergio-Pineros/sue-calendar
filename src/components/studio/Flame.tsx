"use client";
import { useId, useRef, type PointerEvent } from "react";
import { tap } from "./Studio";

export function Flame({ value, unset }: { value: number; unset?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const y = 230 - value * 2.26;
  const shape =
    "M96 223 C40 224 8 179 25 131 C30 116 42 102 45 79 C58 92 60 104 60 112 C69 92 51 55 102 10 C93 58 136 66 130 118 Q145 105 143 82 C207 159 158 221 96 223Z";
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
        <pattern id={id + "pencil"} width="9" height="11" patternUnits="userSpaceOnUse">
          <path
            d="M-2 9Q2 5 9-2 M4 14Q10 8 13 4"
            fill="none"
            stroke="#a04a25"
            strokeWidth=".5"
            strokeLinecap="round"
            opacity=".15"
          />
        </pattern>
      </defs>
      <path
        d={shape}
        fill={unset ? "url(#" + id + "sun)" : "currentColor"}
        opacity={unset ? ".22" : ".09"}
      />
      <g clipPath={"url(#" + id + "clip)"}>
        <g style={{ transform: "translateY(" + y + "px)" }}>
          <path
            fill={"url(#" + id + "sun)"}
            d="M0 0 Q48 -9 95 0 T190 0 V240 H0Z"
          />
          <path
            fill="#ff3e13"
            opacity=".42"
            d="M0 0 Q55 21 95 3 T190 7 V240 H0Z"
          />
          <g clipPath={"url(#" + id + "waterline)"}>
            <path
              fill={"url(#" + id + "fire)"}
              d="M93 225 C37 176 101 140 85 81 C149 134 95 144 126 162 Q140 150 139 134 Q164 213 93 225Z"
              transform={"translate(0 " + -y * 0.83 + ")"}
            />
            <path d="M0 0H190V240H0Z" fill={"url(#" + id + "pencil)"} />
          </g>
        </g>
      </g>
      <path
        d={shape}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity=".44"
      />
      <path
        className="flame-pencil"
        d="M43 190Q58 217 92 220M102 12Q93 38 113 59M150 109Q175 154 159 183M96 224Q121 222 139 211"
        fill="none"
        stroke="currentColor"
        strokeWidth=".8"
        strokeLinecap="round"
        opacity=".33"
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
