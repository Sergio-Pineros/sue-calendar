import { penCircle } from "@/lib/pen";

// Small pen drawings in a 32-unit square. The doubled strokes are intentional.
const strokes = {
  flame:
    "M16 29C8 30 3 23 6 16q2-3 2-6 3 2 3 5C14 11 10 9 17 2c-1 6 7 9 5 14q3-2 3-5c6 9 1 17-9 18ZM16 25C5 19 15 16 16 20c4-6 8 0 0 5Z",
  book: "M3 5Q11 4 16 8 22 4 29 5l.5 20Q23 23 16 28 10 24 2.5 25Z M16 8q-.7 9 0 19 M6 10q3-.3 6 1m-6 4q3-.4 5 1m9-5q2-1 6-1m-6 6q2-1 5-1 M5 28q4-.6 9 1m5 0q4-2 8-1",
  headphones:
    "M3 20C1 0 29-4 29 19M6 14C8 3 23 3 26 14 M8 16C1 14 1 27 7 27l3-1Q11 19 8 16ZM23 16Q21 21 22 27l3 1C32 27 30 13 23 16ZM6 18l1 6m19-6-1 7",
  settings:
    "M14 2l4 .3 1 4 3 1 3-2 3 4-3 3 1 2 4 1-.3 4-4 1-1 3 2 3-4 2-3-2-2 1-1 3-5-1-.3-3-3-2-3 1-2-4 3-2-1-3-4-1 1-4 4-.3 2-3-1-3 3-2 2 2Z M16 11c-7 0-7 11 0 10s6-10-.5-10",
  sun: "M16 9c-8-1-11 13-.5 14S25 8 16 9Z M16 1l-.5 4m8 2 3-3m0 11 4-1m-7 9 3 3m-11 1 .5 4M8 24l-3 3M5 16l-4 1m7-9L5 5",
  moon: "M20 3C6 1-3 21 12 28q11 4 17-8C16 26 9 10 20 3Z M25 6v7m-3-3 6-.5",
  pencil:
    "M4 28l2-8 16-17q3-2 7 4L12 26 4 28Zm3-8q4 1 5 5m7-19 6 5M4 27l4-2m8 3 12-.5",
  close: "M6 5q10 10 20 22M26 6Q16 17 6 26",
  left: "M21 5 9 16q4 4 12 11",
  right: "M11 5q7 5 12 11L11 27",
  check: "M4 16q5 4 8 9Q20 13 28 6",
  camera:
    "M3 10l7-1 2-5h8l2 5 7 .5-.5 17L3 27ZM17 13c-8-1-9 11-1 10s7-10 0-10Zm8 0h.6",
  trash:
    "M4 8l24-.6M8 9l1 19 15-.5L25 8M12 7l.5-4h7L20 7m-7 6 .5 10m6-10-.5 10",
  undo: "M12 5l-8 8 8 7M5 13c18-4 22 2 22 13",
  download: "M15 3q1 8 0 17m-7-7 7 8 8-8M4 22l.5 6 23-1 .5-6",
  upload: "M15 21q1-8 0-17M8 12l7-9 8 9M4 22l.5 6 23-1 .5-6",
  play: "M9 4Q19 9 27 16L9 28Q8 17 9 4Z",
  pause: "M9 5l.5 22 4-.5L13 5ZM20 5l-.5 22h4L24 5Z",
  next: "M5 6q11 6 17 11L5 27 5 6Zm20 0-.5 21",
  previous: "M27 6Q16 12 10 17l17 10V6ZM7 6l.5 21",
  sound: "M3 14v5m6-10-.5 15M16 4l.5 24M23 9l-.5 14m6-10v6",
};

export function Ink({
  name,
  size = 24,
}: {
  name: keyof typeof strokes;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={strokes[name]} />
    </svg>
  );
}

export function DockOutline() {
  return (
    <svg
      aria-hidden="true"
      className="dock-outline"
      viewBox="0 0 360 86"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <path
        fill="var(--card)"
        strokeWidth="1.9"
        d="M44 4C122 1 191 6 262 3Q297 2 323 4C369 7 370 80 319 81Q240 84 168 82C119 81 82 85 38 82C-10 80-9 4 44 4Z"
      />
      <path
        strokeWidth="1.2"
        opacity=".6"
        d="M6 48Q1 7 45 6L87 5M264 80Q290 81 320 79 346 78 353 55M44 84l70-1"
      />
    </svg>
  );
}

export function RecordDrawing() {
  return (
    <svg
      aria-hidden="true"
      className="record-ink"
      viewBox="0 0 180 180"
      fill="none"
    >
      <path d={penCircle(90, 90, 86, .5)} fill="#29241f" stroke="#171611" strokeWidth="2.2" />
      {Array.from({ length: 12 }, (_, i) => (
        <path
          key={i}
          d={penCircle(90, 90, 83 - 3.8 * i, .28, i % 2)}
          stroke={i % 3 ? "#b29a7e" : "#d1bb9d"}
          strokeOpacity={i % 3 ? .23 : .38}
          strokeWidth={i % 3 ? .7 : 1.1}
        />
      ))}
      <path d={penCircle(90, 90, 34, .42)} fill="var(--stain)" stroke="#171611" strokeWidth="1.5" />
      <path d={penCircle(90, 90, 31.5, .42, 1)} stroke="#fff1cf" strokeWidth=".8" opacity=".6" />
    </svg>
  );
}

// Hand-lettered names have a text equivalent for assistive technology.
const words = {
  Today:
    "M2 5Q10 3 17 4M10 4 7 18M19 10c-5-3-10 9-4 8 5-1 6-10 2-9M28 11c-4-6-10 9-4 7 4-2 6-10 7-16q-4 14-2 16M39 10c-4-4-10 9-5 8q3-1 6-9-3 10 1 8M44 10q-2 15 6 0-2 17-8 13-2-2 9-7",
  Journal:
    "M5 5l13-1M14 5C13 19 7 24 3 16l2-2M24 10c-6-4-11 9-5 8 5 0 7-10 2-9M28 10q-4 16 6 0-3 11 1 7M39 10l-1 8q3-10 7-8M48 10l-2 8q9-16 7-3-1 4 2 2M64 10c-6-4-11 10-5 8q3-1 6-9-3 11 1 8M71 14C80-4 73-1 70 14q-1 7 5 2",
  Vibes:
    "M2 4l3 14Q10 9 15 3M16 10q-3 11 1 7M17 5l.2-.5M21 17Q27-4 24 5l-4 13c10-18 12 0 2 0M31 14c11-3 4-9 1-2q-4 9 6 4M47 10c-3-3-10 1-5 4q7 4-3 4",
};
export function TabName({ label }: { label: keyof typeof words }) {
  const width = { Today: 53, Journal: 78, Vibes: 50 }[label];
  return (
    <>
      <span className="sr-only">{label}</span>
      <svg
        aria-hidden="true"
        viewBox={"0 0 " + width + " 25"}
        height="23"
        width={width * 0.92}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={words[label]} />
      </svg>
    </>
  );
}
