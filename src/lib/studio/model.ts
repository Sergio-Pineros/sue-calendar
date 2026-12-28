import { z } from "zod";
import type { DayTask, EnergyCheckIn, EnergyTier } from "../types";

const level = z.number().int().min(0).max(100);
const reading = z.object({ value: level, at: z.iso.datetime() });
const minutes = z.union([
  z.literal(5),
  z.literal(15),
  z.literal(25),
  z.literal(45),
]);
const run = z.object({
  project: z.string().max(120),
  minutes,
  started: z.iso.datetime(),
  energy: level.optional(),
  left: z
    .number()
    .min(0)
    .max(45 * 60_000),
  until: z.number().nullable(),
});
export const moments = ["Morning", "Evening"] as const;
export const voices = ["Cercana", "Directa", "Curiosa", "En silencio"] as const;
export const intentions = ["Crear", "Revisar", "Organizar", "Pausar"] as const;
export const tags = [
  "Trabajo",
  "Movimiento",
  "Compañía",
  "Descanso",
  "A solas",
] as const;
export const answers = ["Me sirvió", "Me costó", "No sé"] as const;
// Keep the existing persisted enum values so saved journals and encrypted backups
// stay compatible. Presentation and model suggestions use English labels.
export const voiceLabels = {
  Cercana: "Warm",
  Directa: "Direct",
  Curiosa: "Curious",
  "En silencio": "Silent",
} as const satisfies Record<(typeof voices)[number], string>;
export const intentionLabels = {
  Crear: "Create",
  Revisar: "Review",
  Organizar: "Organize",
  Pausar: "Rest",
} as const satisfies Record<(typeof intentions)[number], string>;
export const tagLabels = {
  Trabajo: "Work",
  Movimiento: "Movement",
  "Compañía": "Company",
  Descanso: "Rest",
  "A solas": "Alone",
} as const satisfies Record<(typeof tags)[number], string>;
export const answerLabels = {
  "Me sirvió": "It helped",
  "Me costó": "It was hard",
  "No sé": "Not sure",
} as const satisfies Record<(typeof answers)[number], string>;
export const pointCount = 49;

const day = z.object({
  am: reading.optional(),
  pm: reading.optional(),
  curve: z.array(level.nullable()).length(pointCount).optional(),
  note: z.string().max(600).optional(),
  photo: z.boolean().optional(),
  tag: z.enum(tags).optional(),
  sessions: z
    .array(
      z.object({
        project: z.string().max(120),
        cue: z.string().max(240),
        started: z.iso.datetime(),
        energy: level.optional(),
        minutes,
        elapsed: z
          .number()
          .min(0)
          .max(45 * 60_000),
        answer: z.enum(answers).optional(),
      }),
    )
    .optional(),
});
export const bookSchema = z.object({
  days: z.record(z.iso.date(), day),
  voice: z.enum(voices),
  timer: run.nullable(),
});
export const photoSchema = z
  .string()
  .max(4000000)
  .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/);
export const archiveSchema = z
  .object({
    version: z.literal(1),
    book: bookSchema,
    photos: z.record(z.iso.date(), photoSchema),
  })
  .refine(
    ({ book, photos }) =>
      Object.keys(photos).every((k) => book.days[k]?.photo) &&
      Object.keys(book.days).every((k) => !!photos[k] === !!book.days[k].photo),
  );
export type Book = z.infer<typeof bookSchema>;
export type Entry = z.infer<typeof day>;
export type Run = z.infer<typeof run>;
export type Archive = z.infer<typeof archiveSchema>;
export type Moment = "am" | "pm";
export type Curve = (number | null)[];
export type Intention = (typeof intentions)[number];
export function fresh(): Book {
  return { days: {}, voice: "Cercana", timer: null };
}
export function englishDate(iso: string, year = false) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    ...(year ? { year: "numeric" } : { weekday: "long" }),
  });
}
export function recent(entry?: Entry) {
  if (!entry?.am) return entry?.pm;
  return entry.pm && entry.pm.at >= entry.am.at ? entry.pm : entry.am;
}
export function band(value: number): EnergyTier {
  return value < 35 ? "low" : value < 70 ? "steady" : "deep";
}
export function manual(
  entry?: Entry,
  calendar?: EnergyCheckIn | null,
): EnergyCheckIn | null {
  const r = recent(entry);
  if (!r || (calendar && calendar.at >= r.at)) return calendar ?? null;
  return {
    state: r.value < 35 ? "fried" : r.value < 70 ? "steady" : "sharp",
    at: r.at,
  };
}
export function remaining(timer: Run, now: number) {
  return Math.max(
    0,
    Math.min(timer.left, timer.until === null ? timer.left : timer.until - now),
  );
}
export function toggleTimer(timer: Run, now: number): Run {
  return {
    ...timer,
    left: remaining(timer, now),
    until: timer.until === null ? now + timer.left : null,
  };
}
export function lastCues(days: Book["days"], today: string) {
  const seen = new Set<string>();
  return Object.keys(days)
    .filter((k) => k <= today)
    .sort()
    .reverse()
    .flatMap((k) =>
      (days[k].sessions ?? [])
        .slice()
        .reverse()
        .map((s) => ({ ...s, iso: k })),
    )
    .filter((s) => {
      if (seen.has(s.project)) return false;
      seen.add(s.project);
      return !!s.cue;
    });
}
export function suggest(
  book: Book,
  iso: string,
  goal: Intention,
  tasks: DayTask[],
  now = Date.now(),
) {
  const r = recent(book.days[iso]);
  const level =
    r && now - Date.parse(r.at) <= 4 * 3600000 && now >= Date.parse(r.at)
      ? r.value
      : undefined;
  const tier = level === undefined ? undefined : band(level);
  const candidate =
    tasks.find((t) => !t.done && t.tier === tier) ?? tasks.find((t) => !t.done);
  const useful = Object.keys(book.days)
    .filter((k) => k <= iso)
    .sort()
    .reverse()
    .slice(0, 28)
    .flatMap((k) => book.days[k].sessions ?? [])
    .filter(
      (s) =>
        s.energy !== undefined &&
        band(s.energy) === tier &&
        s.answer === "Me sirvió" &&
        s.elapsed >= s.minutes * 54000,
    );
  const votes = new Map<Run["minutes"], number>();
  for (const item of useful)
    votes.set(item.minutes, (votes.get(item.minutes) ?? 0) + 1);
  const best = Array.from(votes).sort((a, b) => b[1] - a[1])[0];
  const learned = goal !== "Pausar" && best && best[1] >= 3;
  const duration: Run["minutes"] =
    goal === "Pausar"
      ? 5
      : learned
        ? best[0]
        : tier === "low"
          ? 5
          : tier === "deep"
            ? 25
            : 15;
  const reason = learned
    ? best[1] + " helpful " + duration + "-minute sessions with similar energy."
    : goal === "Pausar"
      ? "You chose to take a break."
      : level === undefined
        ? "A short session is suggested because there is no recent check-in."
        : "Your latest flame was at " + level + "%. You can adjust the time.";
  const action = {
    Crear: [
      "Try a first version, even if it feels imperfect.",
      "Make a first sketch.",
      "What would you like to try without having to finish it?",
    ],
    Revisar: [
      "You can revisit just one part and polish it.",
      "Review one detail.",
      "Which detail would you like to improve?",
    ],
    Organizar: [
      "Choose something small you can get ready.",
      "Organize one thing.",
      "What would make it easier to come back tomorrow?",
    ],
    Pausar: [
      "Let this time be yours.",
      "Take a break.",
      "What could you let go of for a few minutes?",
    ],
  }[goal];
  return {
    duration,
    level,
    reason,
    task: candidate?.title.slice(0, 120),
    text: action[voices.indexOf(book.voice)] ?? "",
  };
}
export function blankCurve(): Curve {
  return Array(pointCount).fill(null);
}
export function stroke(
  curve: Curve,
  from: number,
  to: number,
  value: number,
): Curve {
  const next = curve.slice(),
    start = curve[from] ?? value;
  for (let n = Math.min(from, to); n <= Math.max(from, to); n++) {
    next[n] =
      from === to
        ? value
        : Math.round(start + ((value - start) * (n - from)) / (to - from));
  }
  return next;
}
export function curvePath(curve: Curve) {
  return curve
    .map((v, i) =>
      v === null
        ? ""
        : (i && curve[i - 1] !== null ? "L" : "M") + i * 6 + " " + (100 - v),
    )
    .join(" ");
}
