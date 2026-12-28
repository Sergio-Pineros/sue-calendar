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
          "This model couldn't choose an idea. You can use Sué's suggestion.",
        );
    } finally {
      if (!controller.signal.aborted) setWorking(false);
    }
  }
  return (
    <details className="model-choice">
      <summary>Local model · experimental</summary>
      <p className="small">
        Choose a trusted GGUF Instruct file up to 384 MiB. The model receives only
        your intention, minutes and tone, and chooses from three ideas. The file
        is used only for this session.
      </p>
      {!model ? (
        <label className="attach">
          Choose GGUF file
          <input
            aria-label="Choose GGUF file"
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
              {working ? "Choosing…" : "Choose an idea"}
            </button>
            <button
              disabled={working}
              onClick={() => {
                setModel(null);
                setReply("");
              }}
            >
              Remove model
            </button>
          </div>
        </>
      )}
      {reply && <p role="status">{reply}</p>}
    </details>
  );
}
