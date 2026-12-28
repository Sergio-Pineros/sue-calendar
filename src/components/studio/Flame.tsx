"use client";
import { useId, useRef, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { tap } from "./Studio";

export function Flame({ value }: { value: number }) {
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
      </defs>
      <path d={shape} fill="currentColor" opacity=".09" />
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
          </g>
        </g>
      </g>
      <path
        d={shape}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.15"
        opacity=".18"
      />
    </svg>
  );
}
export function Meter({
  value,
  change,
}: {
  value: number;
  change: (v: number) => void;
}) {
  const dragging = useRef<number | null>(null);
  function adjust(v: number) {
    v = Math.max(0, Math.min(100, Math.round(v)));
    if (Math.floor(value / 10) !== Math.floor(v / 10)) tap();
    change(v);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (dragging.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    adjust((0.95 - (e.clientY - r.top) / r.height) * 110);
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
        aria-valuetext={value + " %"}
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
            adjust(targets[e.key]);
          }
        }}
        onPointerDown={(e) => {
          dragging.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={move}
        onLostPointerCapture={() => (dragging.current = null)}
      >
        <Flame value={value} />
      </div>
      <div className="studio-row">
        <button
          className="round"
          aria-label="Decrease energy"
          onClick={() => adjust(value - 5)}
        >
          <Minus />
        </button>
        <output>{value} %</output>
        <button
          className="round"
          aria-label="Increase energy"
          onClick={() => adjust(value + 5)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
