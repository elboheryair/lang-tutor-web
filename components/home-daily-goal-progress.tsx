"use client";

import { DAILY_GOAL_ACCENT_COLORS } from "@/lib/daily-goals/goal-accent-colors";
import type { HomeDailyGoalProgressRow } from "@/lib/daily-goals/home-daily-goal-progress";

type HomeDailyGoalProgressProps = {
  rows: HomeDailyGoalProgressRow[];
  languageSelected: boolean;
  className?: string;
};

export function HomeDailyGoalProgress({
  rows,
  languageSelected,
  className = "mt-6",
}: HomeDailyGoalProgressProps) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <section
      className={`${className} w-full rounded-2xl border border-white/10 bg-white/5 p-6`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-white">Today&apos;s goals</h2>
          <p className="mt-1 text-sm text-zinc-400">
            {languageSelected
              ? "Progress for your active daily goals in the selected language."
              : "Choose a learning language above to track today&apos;s progress."}
          </p>
        </div>
      </div>

      {!languageSelected ? (
        <p className="mt-4 text-sm text-zinc-500">
          Pick a language in the selector above to load progress.
        </p>
      ) : (
        <ul className="mt-5 space-y-4">
          {rows.map((row) => {
            const colors = DAILY_GOAL_ACCENT_COLORS[row.id];
            const fillWidth = Math.min(100, row.percent);

            return (
              <li key={row.id}>
                <div className="flex items-end justify-between gap-3 text-sm">
                  <span className="font-medium text-zinc-100">{row.label}</span>
                  <span className="shrink-0 text-right text-xs text-zinc-400">
                    <span className="tabular-nums text-zinc-200">
                      {row.currentLabel}
                    </span>
                    <span className="text-zinc-600"> / </span>
                    <span className="tabular-nums">{row.targetLabel}</span>
                    <span className="ml-2 tabular-nums text-zinc-500">
                      ({row.percent}%)
                    </span>
                  </span>
                </div>
                <div
                  className="relative mt-2 h-2.5 overflow-hidden rounded-full border border-transparent bg-zinc-800/80"
                  style={
                    row.met
                      ? {
                          borderColor: `color-mix(in srgb, ${colors.primary} 55%, transparent)`,
                          boxShadow: `0 0 14px color-mix(in srgb, ${colors.primary} 45%, transparent), inset 0 0 0 1px color-mix(in srgb, ${colors.primary} 25%, transparent)`,
                        }
                      : undefined
                  }
                  role="progressbar"
                  aria-valuenow={fillWidth}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${row.label} daily goal`}
                >
                  <div
                    className="h-full rounded-full transition-[width] duration-500 ease-out"
                    style={{
                      width: `${fillWidth}%`,
                      background: `linear-gradient(90deg, ${colors.secondary}, ${colors.primary})`,
                      boxShadow: row.met
                        ? `0 0 10px color-mix(in srgb, ${colors.primary} 70%, transparent)`
                        : undefined,
                    }}
                  />
                </div>
                {row.met ? (
                  <p
                    className="mt-1.5 text-xs font-medium"
                    style={{ color: colors.primary }}
                  >
                    Target reached
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}