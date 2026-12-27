"use client";
import { useEffect, useRef, useState } from "react";
import { useStudio } from "./Studio";
import { localChoice } from "@/lib/studio/voice";
import type { Intention } from "@/lib/studio/model";

export function LocalVoice({
  goal,
  minutes,
}: {
  goal: Intention;
  minutes: number;
}) {
  const { book, model, setModel } = useStudio();
  const [reply, setReply] = useState("");
  const [working, setWorking] = useState(false);
  const current = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      current.current?.abort();
    },
    [],
  );
  async function run() {
    if (!model || working) return;
    const controller = new AbortController();
    current.current = controller;
    setWorking(true);
    setReply("");
    try {
      const result = await localChoice(
        model,
        goal,
        book.voice,
        minutes,
        controller.signal,
      );
      if (!result) throw Error();
      if (!controller.signal.aborted) setReply(result);
    } catch {
      if (!controller.signal.aborted)
        setReply(
          "Este modelo no pudo elegir una idea. Puedes usar la sugerencia de Sué.",
        );
    } finally {
      if (!controller.signal.aborted) setWorking(false);
    }
  }
  return (
    <details className="model-choice">
      <summary>Modelo local · experimental</summary>
      <p className="small">
        Elige un archivo de confianza GGUF Instruct de hasta 384 MiB. Solo
        recibe la intención, los minutos y el tono. Elige entre tres ideas de
        Sué. El archivo se usa durante esta sesión.
      </p>
      {!model ? (
        <label className="attach">
          Elegir archivo GGUF
          <input
            aria-label="Elegir archivo GGUF"
            type="file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setModel(f);
              setReply("");
            }}
          />
        </label>
      ) : (
        <>
          <p className="small">
            {model.name} · {Math.ceil(model.size / 1048576)} MiB
          </p>
          <div className="studio-row split">
            <button className="back-link" disabled={working} onClick={run}>
              {working ? "Eligiendo…" : "Elegir una idea"}
            </button>
            <button
              disabled={working}
              onClick={() => {
                setModel(null);
                setReply("");
              }}
            >
              Quitar modelo
            </button>
          </div>
        </>
      )}
      {reply && <p role="status">{reply}</p>}
    </details>
  );
}
