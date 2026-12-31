"use client";
import { LocalVoice } from "./LocalVoice";
import { useState, useEffect } from "react";
import { Ink } from "./Ink";
import {
  lastCues,
  remaining,
  toggleTimer,
  suggest,
  intentions,
  answers,
  answerLabels,
  intentionLabels,
  type Intention,
  type Run,
} from "@/lib/studio/model";
import { useSueStore } from "../StoreProvider";
import { useStudio } from "./Studio";

export function Clock({ timer }: { timer: Run }) {
  const [time, setTime] = useState(() => Date.now());
  useEffect(() => {
    if (timer.until === null) return;
    const id = setInterval(() => setTime(Date.now()), 500);
    return () => clearInterval(id);
  }, [timer.until]);
  const secs = Math.ceil(remaining(timer, time) / 1000);
  return (
    <time>
      {String(Math.floor(secs / 60)).padStart(2, "0")}:
      {String(secs % 60).padStart(2, "0")}
    </time>
  );
}

function Active({ timer }: { timer: Run }) {
  const { book, today, save, busy, close, audio } = useStudio();
  const [cue, setCue] = useState("");
  const [answer, setAnswer] = useState<(typeof answers)[number]>();
  const [done, setDone] = useState(() => remaining(timer, Date.now()) === 0);
  useEffect(() => {
    if (timer.until === null) return;
    const end = timer.until;
    const tick = () => {
      if (Date.now() >= end) setDone(true);
    };
    const id = setTimeout(tick, Math.max(0, end - Date.now() + 50));
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [timer.until]);
  async function finish() {
    const { project, started, energy, minutes } = timer;
    const elapsed = minutes * 60000 - remaining(timer, Date.now());
    const day = book.days[today] ?? {};
    const result = {
      project,
      started,
      energy,
      minutes,
      elapsed,
      cue: cue.trim(),
      answer,
    };
    const next = { ...day, sessions: [...(day.sessions ?? []), result] };
    if (
      await save({
        ...book,
        days: { ...book.days, [today]: next },
        timer: null,
      })
    )
      close();
  }
  return (
    <div className="studio-stack">
      <div className="center">
        <h2>{timer.project}</h2>
        <div className="clock">
          <Clock timer={timer} />
        </div>
        {done ? (
          <h3>That’s enough for now.</h3>
        ) : (
          <button
            className="secondary"
            disabled={busy}
            onClick={() =>
              save({ ...book, timer: toggleTimer(timer, Date.now()) })
            }
          >
            {timer.until ? (
              <>
                <Ink name="pause" size={17} />
                Pause
              </>
            ) : (
              <>
                <Ink name="play" size={17} />
                Resume
              </>
            )}
          </button>
        )}
      </div>
      <button className="line-item" onClick={audio.toggle}>
        <Ink name="headphones" />
        {audio.playing ? "Pause " + audio.title : "Listen to Vibes"}
      </button>
      <label>
        Where would you like to pick up tomorrow?
        <textarea
          className="studio-input"
          rows={3}
          maxLength={240}
          placeholder="Open take 3. Start with the window cut."
          value={cue}
          onChange={(e) => setCue(e.target.value)}
        />
      </label>
      <section>
        <h3>Did this session help?</h3>
        <div className="studio-chips">
          {answers.map((v) => (
            <button
              key={v}
              aria-pressed={v === answer}
              onClick={() => setAnswer(v === answer ? undefined : v)}
            >
              {answerLabels[v]}
            </button>
          ))}
        </div>
      </section>
      <button className="primary" disabled={busy} onClick={finish}>
        {cue.trim() ? "Save cue and finish" : "Finish session"}
      </button>
      <button
        disabled={busy}
        onClick={async () => {
          if (await save({ ...book, timer: null })) close();
        }}
      >
        Discard session
      </button>
    </div>
  );
}
export function Workshop() {
  const { book, today, busy, save } = useStudio();
  const { state } = useSueStore();
  const [now] = useState(() => Date.now());
  const [goal, setGoal] = useState<Intention>("Crear");
  const cues = lastCues(book.days, today);
  const suggestion = suggest(
    book,
    today,
    goal,
    state.dayPlans?.[today]?.tasks ?? [],
    now,
  );
  const [name, setName] = useState(cues[0]?.project ?? suggestion.task ?? "");
  const [length, setLength] = useState<Run["minutes"]>();
  const minutes = length ?? suggestion.duration;
  const cue = cues.find((c) => c.project === name);
  function start() {
    const project =
      goal === "Pausar" ? "Break" : name.trim() || intentionLabels[goal];
    const time = Date.now();
    const timer = {
      project,
      minutes,
      started: new Date(time).toISOString(),
      energy: suggestion.level,
      left: minutes * 60000,
      until: time + minutes * 60000,
    };
    void save({ ...book, timer });
  }
  if (book.timer) return <Active timer={book.timer} />;
  return (
    <div className="studio-stack">
      <h2>What would you like to do?</h2>
      <div className="studio-chips">
        {intentions.map((g) => (
          <button
            key={g}
            aria-pressed={goal === g}
            onClick={() => {
              setGoal(g);
              setLength(undefined);
            }}
          >
            {intentionLabels[g]}
          </button>
        ))}
      </div>
      {goal !== "Pausar" && (
        <>
          <label>
            Project or task
            <input
              className="studio-input"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="For example, January short film"
            />
          </label>
          {!!cues.length && (
            <div className="studio-chips">
              {cues.slice(0, 4).map((c) => (
                <button
                  key={c.project}
                  aria-pressed={name === c.project}
                  onClick={() => setName(c.project)}
                >
                  {c.project}
                </button>
              ))}
            </div>
          )}
          {cue && (
            <section className="journal-box">
              <p>Your cue from {cue.iso}</p>
              <blockquote>{cue.cue}</blockquote>
            </section>
          )}
        </>
      )}
      {suggestion.text && (
        <div>
          <h3>{suggestion.text}</h3>
          <details>
            <summary>Why {suggestion.duration} minutes?</summary>
            <p>{suggestion.reason}</p>
          </details>
        </div>
      )}
      {suggestion.text && (
        <LocalVoice key={goal + minutes} goal={goal} minutes={minutes} />
      )}
      <div className="segmented">
        {([5, 15, 25, 45] as const).map((n) => (
          <button
            key={n}
            onClick={() => setLength(n)}
            aria-pressed={minutes === n}
          >
            {n} min
          </button>
        ))}
      </div>
      <button className="primary" disabled={busy} onClick={start}>
        <Ink name="play" size={18} />
        Start {minutes} min
      </button>
    </div>
  );
}
