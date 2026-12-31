"use client";
import { useEffect, useRef, useState } from "react";
import { Ink, RecordDrawing } from "./Ink";
import { useStudio } from "./Studio";
import { remaining, toggleTimer, type Run } from "@/lib/studio/model";
import { nativeStudio as native } from "@/lib/studio/native";
import { Capacitor } from "@capacitor/core";

const playlist = [
  {
    title: "Páramo Mist",
    name: "paramo",
    note: "Piano and mountain air",
  },
  { title: "Studio Light", name: "taller", note: "Strings and wood" },
  { title: "Shore", name: "orilla", note: "The rhythm of the sea" },
];
export function useCoro(stopAt?: number | null) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [error, setError] = useState("");
  useEffect(() => {
    const el = new Audio();
    ref.current = el;
    el.loop = true;
    el.preload = "none";
    el.onplaying = () => setPlaying(true);
    el.onpause = () => setPlaying(false);
    el.onerror = () => {
      setError("Couldn't open the track. Try again.");
      setPlaying(false);
    };
    return () => {
      el.onplaying = el.onpause = el.onerror = null;
      el.pause();
      ref.current = null;
    };
  }, []);
  useEffect(() => {
    if (!stopAt || stopAt <= Date.now()) return;
    function check() {
      if (stopAt && Date.now() >= stopAt) {
        ref.current?.pause();
        clearInterval(id);
        document.removeEventListener("visibilitychange", check);
      }
    }
    const id = window.setInterval(check, 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [stopAt]);
  function select(n: number) {
    const el = ref.current;
    if (!el) return;
    n = (n + playlist.length) % playlist.length;
    setError("");
    if (index !== n || !el.getAttribute("src") || el.error)
      el.src = "/coro/" + playlist[n].name + ".mp3";
    setIndex(n);
    if (Capacitor.getPlatform() === "ios")
      void native.playback().catch(() => {});
    void el.play().catch((e) => {
      if (e.name !== "AbortError") setError("Tap Play to try again.");
    });
  }
  function toggle() {
    if (playing) ref.current?.pause();
    else select(index);
  }
  return {
    index,
    playing,
    error,
    toggle,
    select,
    title: playlist[index].title,
  };
}
export function Coro({ player }: { player: ReturnType<typeof useCoro> }) {
  const { index, playing, error, toggle, select, title } = player;
  return (
    <div className="studio-stack player">
      <h1>Vibes</h1>
      <div className={"record " + playlist[index].name}>
        <div className={"vinyl " + (playing ? "spins" : "")}>
          <RecordDrawing />
          <div>
            <Ink name="sound" size={32} />
          </div>
        </div>
      </div>
      <div className="center">
        <h2>{title}</h2>
        <p>{playlist[index].note}</p>
      </div>
      <div className="studio-row controls">
        <button
          className="round"
          aria-label="Previous track"
          onClick={() => select(index - 1)}
        >
          <Ink name="previous" />
        </button>
        <button
          className="round major"
          aria-label={playing ? "Pause music" : "Play"}
          onClick={toggle}
        >
          {playing ? <Ink name="pause" /> : <Ink name="play" />}
        </button>
        <button
          className="round"
          aria-label="Next track"
          onClick={() => select(index + 1)}
        >
          <Ink name="next" />
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div>
        {playlist.map((item, n) => (
          <button
            key={item.name}
            className="line-item"
            aria-pressed={n === index}
            onClick={() => select(n)}
          >
            <span>0{n + 1}</span>
            {item.title}
            {n === index &&
              (playing ? <Ink name="sound" /> : <Ink name="check" />)}
          </button>
        ))}
      </div>
      <Timer />
      <p className="small center">
        The timer stops the music. All three AI tracks play offline.
      </p>
    </div>
  );
}

function Timer() {
  const { book, vault, save, busy } = useStudio();
  const [minutes, setMinutes] = useState<Run["minutes"]>(25);
  const { timer } = book;
  function start() {
    const now = Date.now();
    const left = minutes * 60000;
    void save({
      ...book,
      timer: {
        project: "Vibes",
        started: new Date(now).toISOString(),
        minutes,
        left,
        until: now + left,
      },
    });
  }
  if (!vault) return null;
  return (
    <section className="vibes-timer">
      {timer ? (
        <Countdown key={timer.until} timer={timer} />
      ) : (
        <>
          <select
            aria-label="Timer length"
            value={minutes}
            onChange={(e) =>
              setMinutes(Number(e.target.value) as Run["minutes"])
            }
          >
            {[5, 15, 25, 45].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
          <button disabled={busy} onClick={start}>
            Start timer
          </button>
        </>
      )}
    </section>
  );
}

function Countdown({ timer }: { timer: Run }) {
  const { book, busy, save } = useStudio();
  const [time, setTime] = useState(() => Date.now());
  const seconds = Math.ceil(remaining(timer, time) / 1000);
  const ticking = !!timer.until && seconds > 0;
  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => setTime(Date.now()), 500);
    return () => clearInterval(id);
  }, [ticking]);
  return (
    <>
      <time>
        {seconds
          ? Math.floor(seconds / 60) +
            ":" +
            String(seconds % 60).padStart(2, "0")
          : "Time’s up"}
      </time>
      {seconds > 0 && (
        <button
          disabled={busy}
          onClick={() =>
            save({ ...book, timer: toggleTimer(timer, Date.now()) })
          }
        >
          {timer.until ? "Pause" : "Resume"}
        </button>
      )}
      <button disabled={busy} onClick={() => save({ ...book, timer: null })}>
        {seconds ? "End" : "Done"}
      </button>
    </>
  );
}
