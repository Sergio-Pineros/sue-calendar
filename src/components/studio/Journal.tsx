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
  spanishDate,
  tags,
  type Entry,
  type Moment,
} from "@/lib/studio/model";
import { readPhoto } from "@/lib/studio/files";
import { useStudio } from "./Studio";
import { Flame, Meter } from "./Flame";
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
          if (!ignore) setMessage("No se pudo abrir la foto.");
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
      setMessage("No pude leer esa foto. Prueba con una imagen JPG o PNG.");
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
  return <img className="journal-photo" src={src} alt="Foto de tu diario" />;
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
        <h2>{night ? "¿Con qué energía cierras?" : "¿Cómo amaneciste?"}</h2>
        <p>
          {night
            ? "Ajusta tu llama de esta noche."
            : "Después de escribir, desliza el dedo sobre la llama."}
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
            <h3>¿Qué marcó tu día?</h3>
            <div className="studio-chips">
              {tags.map((t) => (
                <button
                  key={t}
                  aria-pressed={tag === t}
                  onClick={() => setTag(tag === t ? undefined : t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="journal-box">
        <label>
          Una línea de tu día <span className="small">· opcional</span>
          <textarea
            rows={2}
            className="studio-input"
            placeholder="Me quiero acordar de…"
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
              ? "Abriendo foto…"
              : image
                ? "Cambiar foto"
                : "Foto del diario"}
            <input
              aria-label="Foto del diario"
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
              aria-label="Quitar foto"
              onClick={() => setImage(null)}
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
        <p className="small">
          La foto y la nota son de este día. Se quedan en el dispositivo.
        </p>
      </div>
      <button
        disabled={busy || loading}
        className="primary save"
        onClick={submit}
      >
        <Check size={18} />
        Guardar {night ? "noche" : "mañana"}
      </button>
    </div>
  );
}
function Summary({ day }: { day: Entry }) {
  return (
    <div className="studio-row readings">
      {(["am", "pm"] as const).map((m, i) => (
        <span key={m}>
          {moments[i]} <b>{day[m] ? day[m].value + " %" : "—"}</b>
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
        Cuaderno
      </button>
      <h2>{spanishDate(iso, true)}</h2>
      <Summary day={day} />
      {!!day.curve && (
        <section>
          <h3>Ánimo</h3>
          <Trace curve={day.curve} />
          <div className="studio-row split small">
            <span>Mañana</span>
            <span>Noche</span>
          </div>
        </section>
      )}
      {day.tag && <h3>{day.tag}</h3>}
      {day.note && <blockquote>{day.note}</blockquote>}
      {image && <Photo src={image} />}
      {message && <p role="alert">{message}</p>}
      {day.sessions?.map((s, i) => (
        <div key={i} className="journal-box">
          <h3>{s.project}</h3>
          <p>
            {Math.floor(s.elapsed / 60000)} min {s.answer && "· " + s.answer}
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
            {day[i ? "pm" : "am"] ? "Editar " : "Añadir "}
            {m.toLowerCase()}
          </button>
        ))}
      </div>
      {book.days[iso] &&
        (confirm ? (
          <div className="journal-box">
            <p>
              Se borrará esta página completa, incluidos la foto y los bloques
              de taller. El calendario se conserva.
            </p>
            <div className="studio-row">
              <button onClick={() => setConfirm(false)}>Cancelar</button>
              <button className="danger" disabled={busy} onClick={remove}>
                Confirmar borrado
              </button>
            </div>
          </div>
        ) : (
          <button className="danger" onClick={() => setConfirm(true)}>
            Borrar página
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
          aria-label="Anteriores 28 días"
          className="round"
          disabled={!oldest || oldest >= start}
          onClick={() => setEnd(addDays(end, -28))}
        >
          <ChevronLeft />
        </button>
        <input
          type="date"
          aria-label="Hasta el día"
          max={today}
          value={end}
          onChange={(e) => {
            if (e.target.value && e.target.value <= today)
              setEnd(e.target.value);
          }}
        />
        <button
          aria-label="Siguientes 28 días"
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
        Desde el borde hacia atrás, 28 días. El naranja recuerda tu última llama
        de cada día. Toca una fecha para abrirla.
      </p>
      {days.length === 0 ? (
        <div className="center">
          <h3>Aquí empieza tu cuaderno</h3>
          <button className="back-link" onClick={() => show("ritual", end)}>
            Añadir una página
          </button>
        </div>
      ) : (
        <div>
          {days.map((iso) => (
            <button key={iso} className="line-item" onClick={() => open(iso)}>
              <Flame value={energy[iso] ?? 0} />
              <div>
                <b>{spanishDate(iso, true)}</b>
                <Summary day={book.days[iso]} />
              </div>
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      <button className="secondary" onClick={() => show("privacy")}>
        <LockKeyhole size={18} />
        Privacidad y copias
      </button>
    </div>
  );
}
