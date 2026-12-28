"use client";
import { useEffect, useRef, useState } from "react";
import {
  AudioLines,
  Check,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from "lucide-react";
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
export function useCoro() {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [stopAt, setStopAt] = useState<number | null>(null);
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
    if (!stopAt) return;
    function check() {
      if (stopAt && Date.now() >= stopAt) {
        ref.current?.pause();
        setStopAt(null);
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
      if (e.name !== "AbortError")
        setError("Tap Play to try again.");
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
    stopAt,
    setStopAt,
    toggle,
    select,
    title: playlist[index].title,
  };
}
export function Coro({ player }: { player: ReturnType<typeof useCoro> }) {
  const { index, playing, error, stopAt, setStopAt, toggle, select, title } =
    player;
  return (
    <div className="studio-stack">
      <div className={"record " + playlist[index].name}>
        <div className={"vinyl " + (playing ? "spins" : "")}>
          <div>
            <AudioLines size={32} />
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
          <SkipBack />
        </button>
        <button
          className="round major"
          aria-label={playing ? "Pause music" : "Play"}
          onClick={toggle}
        >
          {playing ? (
            <Pause fill="currentColor" />
          ) : (
            <Play fill="currentColor" />
          )}
        </button>
        <button
          className="round"
          aria-label="Next track"
          onClick={() => select(index + 1)}
        >
          <SkipForward />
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
            {n === index && (playing ? <AudioLines /> : <Check />)}
          </button>
        ))}
      </div>
      <div className="studio-row">
        <label htmlFor="stop">Sleep timer</label>
        <select
          id="stop"
          value={stopAt ?? 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            setStopAt(v ? Date.now() + v * 60000 : null);
          }}
        >
          <option value={0}>No timer</option>
          {stopAt && (
            <option value={stopAt}>
              At{" "}
              {new Date(stopAt).toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </option>
          )}
          {[5, 15, 30, 60].map((n) => (
            <option key={n} value={n}>
              In {n} min
            </option>
          ))}
        </select>
      </div>
      <p className="small">
        Three original AI-generated pieces for Sué. They loop offline as you
        use your calendar.
      </p>
    </div>
  );
}
