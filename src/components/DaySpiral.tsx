"use client";

import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import {
  SPIRAL_CENTER,
  SPIRAL_DAY_TURN,
  SPIRAL_WINDOW_DAYS,
  aheadOpacity,
  spiralSegments,
  penHubPath,
  penTodayLightPath,
  todayNowPoint,
  todayOpacity,
} from "@/lib/period-spiral";
import { addDays, gregorianToSue } from "@/lib/sue-calendar";
import { eventsOnDate } from "@/lib/planning";
import { activeSprintsOn, sprintIntensityOn } from "@/lib/sprints";
import { englishDate } from "@/lib/studio/model";
import { copy } from "@/lib/copy";
import { useNowMinute } from "@/hooks/useNowMinute";
import { useSueStore } from "./StoreProvider";

export function relativeDayLabel(offset: number): string {
  if (offset === 0) return copy.spiral.today;
  if (offset === 1) return copy.spiral.tomorrow;
  return copy.spiral.inDays(offset);
}

function onActivate(handler: () => void) {
  return (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handler();
    }
  };
}

export function DaySpiral({
  todayIso,
  history,
  energy,
  onOpenDay,
}: {
  todayIso: string;
  history?: Record<string, number>;
  energy?: number;
  onOpenDay: (iso: string) => void;
}) {
  const { state } = useSueStore();
  const hatchId = useId().replace(/[^a-zA-Z0-9]/g, "") + "-spiral-hatch";
  const naming = {
    preset: state.settings.naming,
    customNames: state.settings.customPeriodNames,
  };
  const now = useNowMinute();
  const progress = now ? (now.getHours() * 60 + now.getMinutes()) / 1_440 : 0;
  const segments = spiralSegments();
  const backwards = !!history;
  const tint = (value: number | undefined) =>
    value === undefined
      ? undefined
      : "color-mix(in srgb, var(--ember) " +
        (18 + value * 0.68) +
        "%, var(--paper))";
  const dates = useMemo(
    () =>
      Array.from({ length: SPIRAL_WINDOW_DAYS }, (_, offset) =>
        addDays(todayIso, backwards ? -offset : offset),
      ),
    [todayIso, backwards],
  );

  const [shownIso, setShownIso] = useState(todayIso);
  const [turn, setTurn] = useState(0);
  const [instant, setInstant] = useState(false);
  if (shownIso !== todayIso) {
    setShownIso(todayIso);
    setTurn(SPIRAL_DAY_TURN);
    setInstant(true);
  }
  useEffect(() => {
    if (!instant) return;
    let second = 0;
    const first = window.requestAnimationFrame(() => {
      second = window.requestAnimationFrame(() => {
        setInstant(false);
        setTurn(0);
      });
    });
    return () => {
      window.cancelAnimationFrame(first);
      window.cancelAnimationFrame(second);
    };
  }, [instant]);

  const farIso = dates[SPIRAL_WINDOW_DAYS - 1];
  const far = gregorianToSue(farIso, naming);
  const [nowX, nowY] = todayNowPoint(progress);

  return (
    <div className="day-spiral">
      <svg
        viewBox="0 0 800 800"
        className="day-spiral-svg"
        role="group"
        aria-label={history ? "Past 28 days" : "28-day spiral"}
      >
        <defs>
          <pattern id={hatchId} width="12" height="12" patternUnits="userSpaceOnUse">
            <path
              d="M-4 13 Q3 9 12 -3 M2 18 Q8 10 17 3"
              fill="none"
              stroke="var(--ink)"
              strokeWidth="0.9"
              strokeLinecap="round"
              opacity=".11"
            />
          </pattern>
        </defs>
        <g
          className={`day-spiral-rotor ${instant ? "is-instant" : ""}`}
          style={{ ["--spiral-turn" as string]: `${turn}deg` }}
        >
          {segments.map((segment) => {
            const iso = dates[segment.offset];
            const mapped = gregorianToSue(iso, naming);
            const isToday = segment.offset === 0;
            const sprint = activeSprintsOn(state.sprints, iso)[0];
            const intensity = sprint ? sprintIntensityOn(sprint, iso) : null;
            const hasRest = state.restBlocks.some(
              (block) => block.date === iso,
            );
            const hasEvent =
              state.settings.layers.events &&
              eventsOnDate(state.events, iso).length > 0;
            const planned = (state.dayPlans?.[iso]?.tasks ?? []).some(
              (task) => !task.done,
            );
            const tone =
              hasRest || intensity === "rest"
                ? "is-rest"
                : intensity === "push"
                  ? "is-push"
                  : intensity === "light"
                    ? "is-light"
                    : "";
            const dot =
              hasEvent || planned
                ? "event"
                : mapped.moon.name === "full" || mapped.moon.name === "new"
                  ? `moon-${mapped.moon.name}`
                  : "";
            const startsPeriod =
              mapped.isSpecialDay || mapped.sueDayInPeriod === 1;
            const label = history
              ? String(Number(iso.slice(-2)))
              : mapped.isSpecialDay
                ? isToday
                  ? mapped.isYearDay
                    ? copy.year.yearDay
                    : copy.year.leapDay
                  : "✦"
                : String(mapped.sueDayInPeriod);
            const size =
              !history && mapped.isSpecialDay && isToday
                ? segment.labelSize * 0.62
                : segment.labelSize;
            const open = () => onOpenDay(iso);
            const value = history ? history[iso] : isToday ? energy : undefined;

            return (
              <g
                key={segment.offset}
                className={`day-spiral-section ${isToday ? "is-today" : ""} ${history ? "" : tone} ${
                  !history && mapped.isSpecialDay ? "is-special" : ""
                }`}
                role="button"
                tabIndex={0}
                aria-label={`${history ? "Journal" : relativeDayLabel(segment.offset)}, ${englishDate(iso, true)}${!history && mapped.sueDayInPeriod ? ", day " + mapped.sueDayInPeriod : ""}`}
                onClick={open}
                onKeyDown={onActivate(open)}
                style={{
                  opacity: history
                    ? 1
                    : isToday
                      ? todayOpacity(progress)
                      : aheadOpacity(segment.offset),
                }}
                data-offset={segment.offset}
              >
                <path d={segment.path} fill="transparent" stroke="none" aria-hidden="true" />
                <path
                  d={segment.inkPath}
                  className="day-spiral-band"
                  style={{ fill: tint(value) }}
                />
                {value !== undefined && (
                  <path
                    d={segment.inkPath}
                    fill={`url(#${hatchId})`}
                    className="day-spiral-hatch"
                    aria-hidden="true"
                  />
                )}
                <path d={segment.inkEcho} className="day-spiral-echo" aria-hidden="true" />
                {isToday && !history && (
                  <path
                    d={penTodayLightPath(progress)}
                    className="day-spiral-light"
                  />
                )}
                {!history && startsPeriod && segment.offset > 0 && (
                  <line {...segment.edge} className="day-spiral-edge" />
                )}
                <g
                  transform={`translate(${segment.labelX.toFixed(2)} ${segment.labelY.toFixed(2)})`}
                >
                  <g className="day-spiral-upright">
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="day-spiral-number"
                      transform={`rotate(${((segment.offset * 7) % 9) - 4})`}
                      style={{ fontSize: `${(size * 1.20).toFixed(1)}px` }}
                    >
                      {label}
                    </text>
                    {!history && dot && (
                      <circle
                        cy={segment.labelSize * 0.74}
                        r={Math.max(2.6, segment.width * 0.045)}
                        className={`day-spiral-dot ${dot}`}
                      />
                    )}
                  </g>
                </g>
              </g>
            );
          })}
          {now && !history && (
            <circle
              cx={nowX}
              cy={nowY}
              r="5"
              className="day-spiral-now"
              aria-hidden="true"
            />
          )}
        </g>

        <g
          className="day-spiral-hub"
          role="button"
          tabIndex={0}
          aria-label={`${history ? "Journal" : copy.spiral.farthest}, ${englishDate(farIso, true)}`}
          onClick={() => onOpenDay(farIso)}
          onKeyDown={onActivate(() => onOpenDay(farIso))}
          data-offset={SPIRAL_WINDOW_DAYS - 1}
        >
          <path
            d={penHubPath()}
            className="day-spiral-hub-disc"
            style={{ fill: tint(history?.[farIso]) }}
          />
          {history?.[farIso] !== undefined && (
            <path d={penHubPath()} fill={`url(#${hatchId})`} className="day-spiral-hatch" aria-hidden="true" />
          )}
          <path d={penHubPath(1)} className="day-spiral-echo" aria-hidden="true" />
          <text
            x={SPIRAL_CENTER}
            y={SPIRAL_CENTER}
            textAnchor="middle"
            dominantBaseline="central"
            className="day-spiral-hub-number"
          >
            {history
              ? Number(farIso.slice(-2))
              : far.isSpecialDay
                ? "✦"
                : far.sueDayInPeriod}
          </text>
        </g>
      </svg>
    </div>
  );
}
