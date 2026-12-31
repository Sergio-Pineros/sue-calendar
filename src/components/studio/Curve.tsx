"use client";
import { useRef, useState, type PointerEvent } from "react";
import { Ink } from "./Ink";
import { penLine } from "@/lib/pen";
import {
  blankCurve,
  curvePath,
  pointCount,
  stroke,
  type Curve,
} from "@/lib/studio/model";

export function Trace({ curve }: { curve: Curve }) {
  return (
    <svg
      className="mood-graph"
      role="img"
      aria-label="Mood throughout the day"
      viewBox="-4 -6 296 112"
    >
      {Array.from({ length: 13 }, (_, i) => (
        <path
          key={i}
          d={penLine(i * 24, 0, i * 24, 100, 0.7)}
          fill="none"
          stroke="currentColor"
          strokeOpacity=".18"
          strokeDasharray="2 3.5"
          strokeLinecap="round"
        />
      ))}
      <path d={penLine(0, 50, 288, 50, 0.7)} fill="none" stroke="currentColor" strokeOpacity=".23" />
      <path
        d={curvePath(curve)}
        fill="none"
        stroke="var(--ember)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {curve.map((v, i) =>
        v !== null && (!i || curve[i - 1] == null || curve[i + 1] == null) ? (
          <circle key={i} cx={i * 6} cy={100 - v} r="3.1" fill="var(--ember)" />
        ) : null,
      )}
    </svg>
  );
}
const labels = ["Morning", "Afternoon", "Evening"];
export function DrawMood({
  value,
  change,
}: {
  value: Curve;
  change: (c: Curve) => void;
}) {
  const [undo, setUndo] = useState<Curve[]>([]);
  const from = useRef<number | null>(null);
  const points = useRef(value);
  function update(c: Curve) {
    points.current = c;
    change(c);
  }
  function remember() {
    setUndo((old) => [...old.slice(-14), points.current]);
  }
  function draw(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(
      Math.min(
        pointCount - 1,
        Math.max(0, (((e.clientX - rect.left) * 296) / rect.width - 4) / 6),
      ),
    );
    const y = Math.round(
      Math.max(
        0,
        Math.min(100, 106 - (112 * (e.clientY - rect.top)) / rect.height),
      ),
    );
    update(stroke(points.current, from.current ?? x, x, y));
    from.current = x;
  }
  function three(index: number, v: number) {
    const values = [value[0] ?? 50, value[24] ?? 50, value[48] ?? 50];
    values[index] = v;
    const c = blankCurve();
    c[0] = values[0];
    update(stroke(stroke(c, 0, 24, values[1]), 24, 48, values[2]));
  }
  return (
    <section className="mood">
      <div className="studio-row split">
        <h3>How did you feel today?</h3>
        <button
          className="round"
          aria-label="Undo stroke"
          disabled={!undo.length}
          onClick={() => {
            update(undo[undo.length - 1]);
            setUndo(undo.slice(0, -1));
          }}
        >
          <Ink name="undo" size={18} />
        </button>
      </div>
      <p className="small">
        Up for good moments, down for difficult ones. Draw what you remember.
      </p>
      <div
        className="trace"
        onPointerDown={(e) => {
          if (e.isPrimary) {
            e.currentTarget.setPointerCapture(e.pointerId);
            from.current = null;
            remember();
            draw(e);
          }
        }}
        onPointerMove={draw}
        onLostPointerCapture={() => (from.current = null)}
      >
        <Trace curve={value} />
      </div>
      <div className="studio-row split small">
        {labels.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
      <div className="studio-row split">
        <details>
          <summary>Use three points</summary>
          <p className="small">Moving a point replaces the entire trace.</p>
          {labels.map((l, i) => (
            <label key={l}>
              {l}
              <input
                type="range"
                min={0}
                max={100}
                value={value[i * 24] ?? 50}
                onPointerDown={remember}
                onKeyDown={remember}
                onChange={(e) => three(i, Number(e.target.value))}
              />
            </label>
          ))}
        </details>
        <button
          onClick={() => {
            remember();
            update(blankCurve());
          }}
        >
          Clear
        </button>
      </div>
    </section>
  );
}
