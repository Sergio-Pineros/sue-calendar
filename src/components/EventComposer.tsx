"use client";
import { Capacitor } from "@capacitor/core";
import { nativeStudio } from "@/lib/studio/native";

import { useState } from "react";
import { addDays } from "@/lib/sue-calendar";
import { copy } from "@/lib/copy";
import { newLocalEvent } from "@/lib/storage";
import { createGoogleEvent, googleClientId } from "@/lib/google-calendar";
import { createAppleEvent, type CalDavCalendar } from "@/lib/apple-calendar";
import { loadAppleCredentials } from "@/lib/storage";
import { useSueStore } from "./StoreProvider";

export function EventComposer({
  iso,
  appleCalendars = [],
}: {
  iso: string;
  appleCalendars?: CalDavCalendar[];
}) {
  const { state, addEvent } = useSueStore();
  const [title, setTitle] = useState("");
  const [allDay, setAllDay] = useState(true);
  const [time, setTime] = useState("10:00");
  const [target, setTarget] = useState("local");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const native = Capacitor.isNativePlatform();
  const googleCalendars = state.settings.selectedCalendarIds;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setStatus("");
    const start = allDay ? iso : `${iso}T${time}:00`;
    const endDate = time.startsWith("23:") ? addDays(iso, 1) : iso;
    const end = allDay ? addDays(iso, 1) : `${endDate}T${nextHour(time)}:00`;
    try {
      if (target === "device") {
        const date = (s: string) =>
          new Date(
            allDay && Capacitor.getPlatform() === "ios" ? s + "T00:00:00" : s,
          ).getTime();
        const { status } = await nativeStudio.compose({
          title: title.trim(),
          start: date(start),
          end: date(end),
          allDay,
        });
        setStatus(
          status === "saved"
            ? "Guardado en Calendario."
            : status === "opened"
              ? "Confirma el evento en tu calendario."
              : "",
        );
        if (status === "saved") setTitle("");
        return;
      }
      if (target.startsWith("google:")) {
        const calendarId = target.slice(7);
        const created = await createGoogleEvent(calendarId, {
          title: title.trim(),
          start,
          end,
          allDay,
        });
        addEvent(created);
      } else if (target.startsWith("apple:")) {
        const creds = loadAppleCredentials();
        const calendar = appleCalendars.find(
          (item) => item.url === target.slice(6),
        );
        if (!creds || !calendar) {
          throw new Error(
            "Connect Apple Calendar in Settings first, and opt in to remember the password.",
          );
        }
        const created = await createAppleEvent(
          creds.appleId,
          creds.appPassword,
          calendar,
          {
            title: title.trim(),
            start,
            end,
            allDay,
          },
        );
        addEvent(created);
      } else {
        addEvent(newLocalEvent({ title: title.trim(), start, end, allDay }));
      }
      setTitle("");
      setStatus(copy.event.created);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : copy.event.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="space-y-3" onSubmit={submit}>
      <h2 className="display text-2xl">{copy.day.addEvent}</h2>
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder={copy.day.title}
        className="ghost-input w-full"
      />
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(event) => setAllDay(event.target.checked)}
            className="accent-ink"
          />
          {copy.day.allDay}
        </label>
        {!allDay && (
          <input
            type="time"
            value={time}
            onChange={(event) => setTime(event.target.value)}
            className="ghost-input"
          />
        )}
        <select
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className="ghost-input"
        >
          <option value="local">{copy.day.local}</option>
          {native && <option value="device">Calendario del teléfono</option>}
          {googleClientId() &&
            googleCalendars.map((id) => (
              <option key={id} value={`google:${id}`}>
                Google · {id}
              </option>
            ))}
          {appleCalendars.map((calendar) => (
            <option key={calendar.url} value={`apple:${calendar.url}`}>
              Apple · {calendar.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        disabled={busy}
        className="btn-fill rounded-full px-4 text-sm disabled:opacity-60"
      >
        {busy ? copy.day.creating : copy.day.create}
      </button>
      {status && <p className="text-sm text-brass">{status}</p>}
    </form>
  );
}

function nextHour(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const next = ((h || 0) + 1) % 24;
  return `${String(next).padStart(2, "0")}:${String(m || 0).padStart(2, "0")}`;
}
