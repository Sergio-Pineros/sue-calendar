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
    title: "Niebla de páramo",
    name: "paramo",
    note: "Piano y aire de montaña",
  },
  { title: "Luz de taller", name: "taller", note: "Cuerdas y madera" },
  { title: "Orilla", name: "orilla", note: "El vaivén del mar" },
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
      setError("No se pudo abrir la pista. Prueba otra vez.");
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
        setError("Pulsa reproducir para volver a intentar.");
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
          aria-label="Anterior"
          onClick={() => select(index - 1)}
        >
          <SkipBack />
        </button>
        <button
          className="round major"
          aria-label={playing ? "Pausar música" : "Reproducir"}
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
          aria-label="Siguiente"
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
        <label htmlFor="stop">Apagar</label>
        <select
          id="stop"
          value={stopAt ?? 0}
          onChange={(e) => {
            const v = Number(e.target.value);
            setStopAt(v ? Date.now() + v * 60000 : null);
          }}
        >
          <option value={0}>Sin temporizador</option>
          {stopAt && (
            <option value={stopAt}>
              A las{" "}
              {new Date(stopAt).toLocaleTimeString("es", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </option>
          )}
          {[5, 15, 30, 60].map((n) => (
            <option key={n} value={n}>
              En {n} min
            </option>
          ))}
        </select>
      </div>
      <p className="small">
        Tres piezas originales creadas con IA para Sué. Se repiten sin conexión
        y puedes escucharlas mientras usas el calendario.
      </p>
    </div>
  );
}
