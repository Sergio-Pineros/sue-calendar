"use client";
import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { pack, unpack } from "@/lib/studio/vault";
import { saveFile } from "@/lib/studio/files";
import { fresh, voices, voiceLabels, type Archive } from "@/lib/studio/model";
import { useStudio } from "./Studio";

export function Privacy() {
  const { book, vault, busy, save, close } = useStudio();
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<Archive | "erase" | null>(null);
  const [waiting, setWaiting] = useState(false);
  const [info, setInfo] = useState("");
  const disabled = waiting || busy || !vault;
  async function copy(file?: File) {
    if (!vault) return;
    setWaiting(true);
    setInfo("");
    setPending(null);
    try {
      if (file) setPending(await unpack(file, password));
      else {
        await saveFile(await pack(await vault.snapshot(book), password));
        setInfo("Keep your .sue file and password separate.");
      }
      setPassword("");
    } catch {
      setInfo(
        file
          ? "Check the password or file. Your journal is unchanged."
          : "Couldn't create the backup. Check your free space and try again.",
      );
    } finally {
      setWaiting(false);
    }
  }
  async function replace() {
    if (!pending) return;
    const reset = pending === "erase";
    if (
      await save(
        reset ? fresh() : pending.book,
        reset ? {} : pending.photos,
        true,
      )
    )
      close();
  }
  return (
    <div className="studio-stack">
      <h2>Your journal is yours.</h2>
      <p>
        Photos, flame readings, mood traces and project cues are encrypted in this
        app. The key is also on your device. Anyone who opens Sué can read your
        journal.
      </p>
      <p>
        Your calendar is stored separately without additional encryption. This
        backup contains only your journal and workshop.
      </p>
      <section>
        <h3>Suggestion voice</h3>
        <div className="studio-chips">
          {voices.map((v) => (
            <button
              key={v}
              aria-pressed={v === book.voice}
              disabled={disabled}
              onClick={() => save({ ...book, voice: v })}
            >
              {voiceLabels[v]}
            </button>
          ))}
        </div>
        <p className="small">
          Local rules use your latest flame, tasks and helpful sessions. Journal
          photos and text are excluded.
        </p>
      </section>
      <section className="journal-box">
        <h3>Password-protected backup</h3>
        <p className="small">
          If you lose the password, we cannot recover the file. Make a backup
          before deleting the app or clearing its data.
        </p>
        <input
          type="password"
          autoComplete="new-password"
          className="studio-input"
          aria-label="Backup password"
          placeholder="At least 10 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="studio-row split">
          <button
            disabled={disabled || password.length < 10}
            className="back-link"
            onClick={() => copy()}
          >
            <Download size={17} />
            Export
          </button>
          <label
            className="attach"
            aria-disabled={disabled || password.length < 10}
          >
            <Upload size={17} />
            Restore
            <input
              type="file"
              disabled={disabled || password.length < 10}
              aria-label="Restore"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void copy(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
        <p role="status">{waiting ? "Processing…" : info}</p>
      </section>
      {pending ? (
        <section className="journal-box">
          <h3>
            {pending === "erase"
              ? "Delete your entire journal and workshop?"
              : "Replace the journal with " +
                Object.keys(pending.book.days).length +
                " pages?"}
          </h3>
          <p>
            Your current journal and workshop data will be lost. This cannot be
            undone.
          </p>
          <div className="studio-row split">
            <button onClick={() => setPending(null)}>Cancel</button>
            <button className="danger" disabled={disabled} onClick={replace}>
              {pending === "erase" ? "Confirm deletion" : "Replace"}
            </button>
          </div>
        </section>
      ) : (
        <button
          className="danger"
          disabled={disabled}
          onClick={() => setPending("erase")}
        >
          Delete journal and workshop
        </button>
      )}
    </div>
  );
}
