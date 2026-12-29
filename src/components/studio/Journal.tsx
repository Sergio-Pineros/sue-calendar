"use client";
import { useEffect, useState } from "react";
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  LockKeyhole,
  Trash2,
} from "lucide-react";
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

export function Ritual({ iso, initial }: { iso: string; initial: Moment }) {
  const { book, save, busy, show, close, today } = useStudio();
  const day: Entry = book.days[iso] ?? {};
  const [moment, setMoment] = useState(initial);
  const night = moment === "pm";
  const [levels, setLevels] = useState({
    am: day.am?.value ?? 50,
    pm: day.pm?.value ?? 50,
  });
  const [curve, setCurve] = useState(day.curve ?? blankCurve);
  const [note, setNote] = useState(day.note ?? "");
  const [tag, setTag] = useState(day.tag);
  const { image, setImage, choose, message, loading } = usePhoto(iso);
  async function submit() {
    const entry: Entry = {
      ...day,
      [moment]: { value: levels[moment], at: new Date().toISOString() },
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
      if (iso === today) close();
      else show("entry", iso);
    }
  }
  return (
    <div className="studio-stack">
      <div className="segmented">
        {moments.map((label, i) => (
          <button
            key={label}
            aria-pressed={night === !!i}
            onClick={() => setMoment(i ? "pm" : "am")}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="center">
        <h2>{night ? "How are you ending the day?" : "How are you feeling today?"}</h2>
        <p>
          {night
            ? "Adjust your evening flame."
            : "Slide your finger to fill your flame."}
        </p>
      </div>
      <Meter
        value={levels[moment]}
        change={(v) => setLevels({ ...levels, [moment]: v })}
      />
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
            <Camera size={19} />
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
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <p className="small">Photo and note · only on this device.</p>
      </div>
      <button
        disabled={busy || loading}
        className="primary save"
        onClick={submit}
      >
        <Check size={18} />
        Save {night ? "evening" : "morning"}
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
  const { book, save, busy, show, today } = useStudio();
  const day = book.days[iso] ?? {};
  const { image, message } = usePhoto(iso);
  const [confirm, setConfirm] = useState(false);
  async function remove() {
    const days = { ...book.days };
    delete days[iso];
    if (await save({ ...book, days }, { [iso]: null })) show("archive");
  }
  return (
    <div className="studio-stack">
      <button className="back-link" onClick={() => show("archive")}>
        <ChevronLeft size={17} />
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
            {Math.floor(s.elapsed / 60000)} min {s.answer && "· " + answerLabels[s.answer]}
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
              This entire page will be deleted, including its photo and workshop
              sessions. Your calendar will be kept.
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
  const { book, today, show } = useStudio();
  const [end, setEnd] = useState(today);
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
  const oldest = Object.keys(book.days).sort()[0];
  return (
    <div className="studio-stack">
      <div className="studio-row split">
        <button
          aria-label="Previous 28 days"
          className="round"
          disabled={!oldest || oldest >= start}
          onClick={() => setEnd(addDays(end, -28))}
        >
          <ChevronLeft />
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
          <ChevronRight />
        </button>
      </div>
      <div className="archive-wheel">
        <DaySpiral todayIso={end} onOpenDay={open} history={energy} />
      </div>
      <p className="small center">
        28 days, from the edge back in time. Orange shows your latest flame for
        each day. Tap a date to open it.
      </p>
      {days.length === 0 ? (
        <div className="center">
          <h3>Your journal starts here</h3>
          <button className="back-link" onClick={() => show("ritual", end)}>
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
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      <button className="secondary" onClick={() => show("privacy")}>
        <LockKeyhole size={18} />
        Privacy & backups
      </button>
    </div>
  );
}
