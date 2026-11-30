"use client";

import { saveDailyGoalsPreferences } from "@/app/(authenticated)/dashboard/actions";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import {
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import { formatPracticeDuration } from "@/lib/analytics/activity-date";
import { useCallback, useEffect, useId, useRef, useState, useTransition } from "react";

type DailyGoalsWellnessProps = {
  initialPreferences: DailyGoalsPreferences;
};

type GoalMetricId = "words" | "lines" | "time";

const GOAL_METRICS: {
  id: GoalMetricId;
  label: string;
  enabledKey: keyof DailyGoalsPreferences;
  targetKey: keyof DailyGoalsPreferences;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  inputSuffix: string;
}[] = [
  {
    id: "words",
    label: "Words",
    enabledKey: "wordsEnabled",
    targetKey: "wordsTarget",
    min: 50,
    max: 3000,
    step: 25,
    format: (v) => v.toLocaleString(),
    inputSuffix: "words / day",
  },
  {
    id: "lines",
    label: "Lines",
    enabledKey: "linesEnabled",
    targetKey: "linesTarget",
    min: 5,
    max: 300,
    step: 5,
    format: (v) => v.toLocaleString(),
    inputSuffix: "lines / day",
  },
  {
    id: "time",
    label: "Time spent",
    enabledKey: "timeEnabled",
    targetKey: "timeTargetMinutes",
    min: 5,
    max: 120,
    step: 5,
    format: (v) => formatPracticeDuration(v * 60),
    inputSuffix: "per day",
  },
];

export function DailyGoalsWellness({
  initialPreferences,
}: DailyGoalsWellnessProps) {
  const sectionId = useId();
  const [preferences, setPreferences] = useState(() =>
    normalizeDailyGoalsPreferences(initialPreferences),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preferencesRef = useRef(preferences);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  const queueSave = useCallback((next: DailyGoalsPreferences) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      startTransition(async () => {
        const result = await saveDailyGoalsPreferences(next);
        if (!result.ok) {
          setError(result.error ?? "Could not save your preferences.");
        } else {
          setError(null);
        }
      });
    }, 400);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const patch = useCallback(
    (partial: Partial<DailyGoalsPreferences>) => {
      const next = normalizeDailyGoalsPreferences({
        ...preferencesRef.current,
        ...partial,
      });
      setPreferences(next);
      queueSave(next);
    },
    [queueSave],
  );

  return (
    <section
      className="mt-10 w-full rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={`${sectionId}-heading`}
    >
      <h2
        id={`${sectionId}-heading`}
        className="text-lg font-semibold text-white"
      >
        Daily Goals &amp; Wellness
      </h2>
      <p className="mt-2 text-sm text-zinc-400">
        Set optional daily targets and keep your reading sessions comfortable.
      </p>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-indigo-300">
        Daily goals
      </h3>

      <ul className="mt-4 space-y-4">
        {GOAL_METRICS.map((metric) => {
          const enabled = Boolean(preferences[metric.enabledKey]);
          const target = Number(preferences[metric.targetKey]);
          const rowId = `${sectionId}-${metric.id}`;

          return (
            <li
              key={metric.id}
              className="rounded-xl border border-white/10 bg-zinc-950/40 px-4 py-3"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-zinc-100">
                  {metric.label}
                </span>
                <ToggleSwitch
                  checked={enabled}
                  ariaLabel={`${metric.label} daily goal`}
                  disabled={isPending}
                  onChange={(next) =>
                    patch({ [metric.enabledKey]: next } as Partial<DailyGoalsPreferences>)
                  }
                />
              </div>

              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                  enabled
                    ? "mt-3 grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }`}
                aria-hidden={!enabled}
              >
                <div className="min-h-0 overflow-hidden">
                  <label
                    htmlFor={`${rowId}-slider`}
                    className="flex items-center justify-between text-xs text-zinc-500"
                  >
                    <span>Daily target</span>
                    <span className="font-medium text-indigo-200">
                      {metric.id === "time"
                        ? `${target} min`
                        : `${metric.format(target)} ${metric.inputSuffix}`}
                    </span>
                  </label>
                  <input
                    id={`${rowId}-slider`}
                    type="range"
                    min={metric.min}
                    max={metric.max}
                    step={metric.step}
                    value={target}
                    disabled={!enabled || isPending}
                    onChange={(event) =>
                      patch({
                        [metric.targetKey]: Number(event.target.value),
                      } as Partial<DailyGoalsPreferences>)
                    }
                    className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-700 accent-indigo-500 disabled:opacity-60"
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-indigo-300">
        Eye protection
      </h3>

      <div className="mt-4 rounded-xl border border-white/10 bg-zinc-950/40 px-4 py-3">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm font-medium text-zinc-100">
            Reading break reminders
          </span>
          <ToggleSwitch
            checked={preferences.eyeBreakEnabled}
            ariaLabel="Eye protection break reminders"
            disabled={isPending}
            onChange={(next) => patch({ eyeBreakEnabled: next })}
          />
        </div>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
            preferences.eyeBreakEnabled
              ? "mt-3 grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
          aria-hidden={!preferences.eyeBreakEnabled}
        >
          <div className="min-h-0 overflow-hidden">
            <label
              htmlFor={`${sectionId}-eye-slider`}
              className="flex items-center justify-between text-xs text-zinc-500"
            >
              <span>Remind me after</span>
              <span className="font-medium text-indigo-200">
                {preferences.eyeBreakMinutes} minutes of reading
              </span>
            </label>
            <input
              id={`${sectionId}-eye-slider`}
              type="range"
              min={5}
              max={60}
              step={5}
              value={preferences.eyeBreakMinutes}
              disabled={!preferences.eyeBreakEnabled || isPending}
              onChange={(event) =>
                patch({ eyeBreakMinutes: Number(event.target.value) })
              }
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-zinc-700 accent-indigo-500 disabled:opacity-60"
            />
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-400 italic">
          Rest your eyes: taking a brief break every 20 minutes reduces digital
          eye strain and keeps your focus sharp.
        </p>
      </div>

      {isPending && (
        <p className="mt-3 text-sm text-zinc-500" role="status">
          Saving…
        </p>
      )}
      {error && (
        <p className="mt-3 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}