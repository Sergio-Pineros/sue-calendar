"use client";
import { useEffect, useState } from "react";
import { Ink } from "./Ink";
import { addDays } from "@/lib/iso-date";
import {
  blankCurve,
  moments,
  recent,
  englishDate,
  tags,
  tagLabels,
  answerLabels,
  type Entry,
  type Moment,
} from "@/lib/studio/model";
import { readPhoto } from "@/lib/studio/files";
import { useStudio } from "./Studio";
import { Flame, Meter, flameDescription } from "./Flame";
import { DrawMood, Trace } from "./Curve";
import { DaySpiral } from "../DaySpiral";

function usePhoto(iso: string) {
  const { book, vault } = useStudio();
  const has = book.days[iso]?.photo;
  const [image, setImage] = useState<string | null | undefined>(undefined);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    let ignore = false;
    if (has && vault)
      void vault
        .photo(iso)
        .then((src) => {
          if (!ignore) setImage(src);
        })
        .catch(() => {
          if (!ignore) setMessage("Couldn't open the photo.");
        });
    return () => {
      ignore = true;
    };
  }, [iso, vault, has]);
  async function choose(file: File) {
    setLoading(true);
    setMessage("");
    try {
      setImage(await readPhoto(file));
    } catch {
      setMessage("Couldn't read that photo. Try a JPG or PNG.");
    } finally {
      setLoading(false);
    }
  }
  return {
    image,
    setImage,
    choose,
    message,
    loading: loading || !!(has && image === undefined && !message),
  };
}
function Photo({ src }: { src: string }) {
  // Local data URLs must never go through the Next image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="journal-photo" src={src} alt="Journal photo" />;
}

export function Ritual({
  iso,
  initial,
  memoryOnly,
}: {
  iso: string;
  initial: Moment;
  memoryOnly: boolean;
}) {
  const { book, save, busy, show, close } = useStudio();
  const day: Entry = book.days[iso] ?? {};
  const moment = initial;
  const night = moment === "pm";
  const [level, setLevel] = useState(day[moment]?.value);
  const [curve, setCurve] = useState(day.curve ?? blankCurve);
  const [note, setNote] = useState(day.note ?? "");
  const [tag, setTag] = useState(day.tag);
  const { image, setImage, choose, message, loading } = usePhoto(iso);
  const hasContent =
    level !== undefined ||
    !!note.trim() ||
    !!image ||
    !!tag ||
    curve.some((v) => v !== null);
  async function submit() {
    const entry: Entry = {
      ...day,
      ...(memoryOnly || level === undefined || level === day[moment]?.value
        ? {}
        : { [moment]: { value: level, at: new Date().toISOString() } }),
      note: note.trim() || undefined,
      photo: image === undefined ? day.photo : !!image,
      tag,
      curve: curve.some((v) => v !== null) ? curve : undefined,
    };
    if (
      await save(
        { ...book, days: { ...book.days, [iso]: entry } },
        image === undefined ? {} : { [iso]: image },
      )
    ) {
      if (memoryOnly) close();
      else show("entry", iso);
    }
  }
  return (
    <div className="studio-stack">
      {!memoryOnly && (
        <>
          <h2 className="center">{night ? "Evening" : "Morning"} flame</h2>
          <Meter
            value={level ?? 0}
            unset={level === undefined}
            change={setLevel}
          />
        </>
      )}
      {night && (
        <>
          <DrawMood value={curve} change={setCurve} />
          <div>
            <h3>What shaped your day?</h3>
            <div className="studio-chips">
              {tags.map((t) => (
                <button
                  key={t}
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? undefined : t)}
                >
                  {tagLabels[t]}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="journal-box">
        <label>
          A line about your day <span className="small">· optional</span>
          <textarea
            rows={2}
            className="studio-input"
            placeholder="I'd like to remember…"
            maxLength={600}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {image && <Photo src={image} />}
        {message && <p role="alert">{message}</p>}
        <div className="studio-row split">
          <label className="attach">
            <Ink name="camera" size={19} />
            {loading
              ? "Opening photo…"
              : image
                ? "Change photo"
                : "Journal photo"}
            <input
              aria-label="Journal photo"
              type="file"
              accept="image/*"
              disabled={loading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void choose(f);
                e.target.value = "";
              }}
            />
          </label>
          {(image || (message && day.photo)) && (
            <button
              className="round"
              aria-label="Remove photo"
              onClick={() => setImage(null)}
            >
              <Ink name="trash" size={18} />
            </button>
          )}
        </div>
        <p className="small">Photo and note · only on this device.</p>
      </div>
      <button
        disabled={busy || loading || (!hasContent && !book.days[iso])}
        className="primary save"
        onClick={submit}
      >
        <Ink name="check" size={18} />
        {memoryOnly ? "Save page" : night ? "Save evening" : "Save morning"}
      </button>
    </div>
  );
}
function Summary({ day }: { day: Entry }) {
  return (
    <div className="studio-row readings">
      {(["am", "pm"] as const).map((m, i) => (
        <span key={m}>
          {moments[i]}
          {day[m] ? (
            <span role="img" aria-label={flameDescription(day[m].value)}>
              <Flame value={day[m].value} />
            </span>
          ) : (
            " —"
          )}
        </span>
      ))}
    </div>
  );
}
export function EntryPage({ iso }: { iso: string }) {
  const { book, save, busy, show, close, today } = useStudio();
  const day = book.days[iso] ?? {};
  const { image, message } = usePhoto(iso);
  const [confirm, setConfirm] = useState(false);
  async function remove() {
    const days = { ...book.days };
    delete days[iso];
    if (await save({ ...book, days }, { [iso]: null })) close();
  }
  return (
    <div className="studio-stack">
      <button className="back-link" onClick={close}>
        <Ink name="left" size={17} />
        Journal
      </button>
      <h2>{englishDate(iso, true)}</h2>
      <Summary day={day} />
      {!!day.curve && (
        <section>
          <h3>Mood</h3>
          <Trace curve={day.curve} />
          <div className="studio-row split small">
            <span>Morning</span>
            <span>Evening</span>
          </div>
        </section>
      )}
      {day.tag && <h3>{tagLabels[day.tag]}</h3>}
      {day.note && <blockquote>{day.note}</blockquote>}
      {image && <Photo src={image} />}
      {message && <p role="alert">{message}</p>}
      {day.sessions?.map((s, i) => (
        <div key={i} className="journal-box">
          <h3>{s.project}</h3>
          <p>
            {Math.floor(s.elapsed / 60000)} min{" "}
            {s.answer && "· " + answerLabels[s.answer]}
          </p>
          {s.cue && <blockquote>{s.cue}</blockquote>}
        </div>
      ))}
      <div className="studio-chips">
        {moments.map((m, i) => (
          <button
            key={m}
            disabled={iso > today}
            onClick={() => show("ritual", iso, i ? "pm" : "am")}
          >
            {day[i ? "pm" : "am"] ? "Edit " : "Add "}
            {m.toLowerCase()}
          </button>
        ))}
      </div>
      {book.days[iso] &&
        (confirm ? (
          <div className="journal-box">
            <p>
              This will delete the entire page, including any photos and past
              sessions.
            </p>
            <div className="studio-row">
              <button onClick={() => setConfirm(false)}>Cancel</button>
              <button className="danger" disabled={busy} onClick={remove}>
                Confirm deletion
              </button>
            </div>
          </div>
        ) : (
          <button className="danger" onClick={() => setConfirm(true)}>
            Delete page
          </button>
        ))}
    </div>
  );
}

export function ArchivePage() {
  const {
    book,
    today,
    show,
    journalDate: date,
    setJournalDate: setEnd,
  } = useStudio();
  const end = date && date < today ? date : today;
  const start = addDays(end, -27);
  const days = Object.keys(book.days)
    .filter((d) => d >= start && d <= end)
    .sort()
    .reverse();
  const energy: Record<string, number> = {};
  days.forEach((k) => {
    const r = recent(book.days[k]);
    if (r) energy[k] = r.value;
  });
  const open = (date: string) => show("entry", date);
  return (
    <div className="studio-stack archive">
      <h1>Journal</h1>
      <div className="studio-row split">
        <button
          aria-label="Previous 28 days"
          className="round"
          onClick={() => setEnd(addDays(end, -28))}
        >
          <Ink name="left" />
        </button>
        <input
          type="date"
          aria-label="Through date"
          max={today}
          value={end}
          onChange={(e) => {
            if (e.target.value && e.target.value <= today)
              setEnd(e.target.value);
          }}
        />
        <button
          aria-label="Next 28 days"
          className="round"
          disabled={end >= today}
          onClick={() =>
            setEnd(addDays(end, 28) > today ? today : addDays(end, 28))
          }
        >
          <Ink name="right" />
        </button>
      </div>
      {end !== today && (
        <button className="back-link" onClick={() => setEnd(undefined)}>
          Back to today
        </button>
      )}
      <div className="archive-wheel">
        <DaySpiral todayIso={end} onOpenDay={open} history={energy} />
      </div>
      <p className="small center">
        Tap a day to open it. Darker orange means more energy.
      </p>
      {days.length === 0 ? (
        <div className="center">
          <h3>
            {Object.keys(book.days).length
              ? "No entries for these dates"
              : "Your journal starts here"}
          </h3>
          <button className="back-link" onClick={() => open(end)}>
            Add a page
          </button>
        </div>
      ) : (
        <div>
          {days.map((iso) => (
            <button key={iso} className="line-item" onClick={() => open(iso)}>
              <div>
                <b>{englishDate(iso, true)}</b>
                <Summary day={book.days[iso]} />
              </div>
              <Ink name="right" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
