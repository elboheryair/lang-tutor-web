"use client";

import { ToggleSwitch } from "@/components/ui/toggle-switch";
import {
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import { usePersistDailyGoalsPreferences } from "@/lib/daily-goals/use-persist-daily-goals-preferences";
import { formatPracticeDuration } from "@/lib/analytics/activity-date";
import { useId } from "react";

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
  const { preferences, patch, isPending, error } =
    usePersistDailyGoalsPreferences(initialPreferences);

  return (
    <section
      className="mt-10 w-full rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={`${sectionId}-heading`}
    >
      <h2
        id={`${sectionId}-heading`}
        className="text-lg font-semibold text-white"
      >
        Daily goals
      </h2>
      <p className="mt-2 text-sm text-zinc-400">
        Set optional daily targets for words, lines, and practice time.
      </p>

      <ul className="mt-6 space-y-4">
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