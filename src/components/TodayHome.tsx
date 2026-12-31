"use client";

import { useState } from "react";
import { useNowMinute } from "@/hooks/useNowMinute";
import { englishDate, type Moment } from "@/lib/studio/model";
import { useStudio } from "./studio/Studio";
import { Meter } from "./studio/Flame";
import { Ink } from "./studio/Ink";

export function TodayHome() {
  const { today } = useStudio();
  const now = useNowMinute();
  const moment = (now?.getHours() ?? 0) >= 18 ? "pm" : "am";
  return <CheckIn key={today + moment} iso={today} initial={moment} />;
}

function CheckIn({ iso, initial }: { iso: string; initial: Moment }) {
  const { book, busy, save, show, selectedMoment, setSelectedMoment } =
    useStudio();
  const windowKey = iso + initial;
  const moment =
    selectedMoment?.window === windowKey ? selectedMoment.moment : initial;
  const [draft, setDraft] = useState<number>();
  const day = book.days[iso];
  const level = day?.[moment]?.value;
  const night = moment === "pm";

  async function record(value: number) {
    const entry = { ...day, [moment]: { value, at: new Date().toISOString() } };
    await save({ ...book, days: { ...book.days, [iso]: entry } });
    setDraft(undefined);
  }
  return (
    <section className="check-in">
      <div>
        <time dateTime={iso}>{englishDate(iso)}</time>
        <h1>{night ? "How’s your evening?" : "How’s your morning?"}</h1>
      </div>
      <div className="day-switch" role="group" aria-label="Time of day">
        {(["am", "pm"] as const).map((m) => (
          <button
            key={m}
            aria-pressed={m === moment}
            disabled={busy}
            onClick={() => {
              setSelectedMoment({ window: windowKey, moment: m });
              setDraft(undefined);
            }}
          >
            <Ink name={m === "am" ? "sun" : "moon"} size={21} />
            {m === "am" ? "Morning" : "Evening"}
          </button>
        ))}
      </div>
      <div className="ember">
        <Meter
          key={moment}
          value={draft ?? level ?? 0}
          unset={draft === undefined && level === undefined}
          disabled={busy}
          change={setDraft}
          commit={record}
          cancel={() => setDraft(undefined)}
        />
        <p role="status">
          {busy
            ? "Saving…"
            : level === undefined
              ? "Slide up or down to set your energy"
              : "Saved · Slide to adjust"}
        </p>
      </div>
      <button
        className="memory-link"
        disabled={busy}
        onClick={() => show("memory", iso, moment)}
      >
        <Ink name="pencil" size={23} />
        {night
          ? "Draw your day"
          : day?.note || day?.photo
            ? "Edit your note"
            : "Add a note or photo"}
      </button>
    </section>
  );
}
