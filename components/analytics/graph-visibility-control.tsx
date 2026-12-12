"use client";

import type { AnalyticsUiClasses } from "@/lib/analytics/analytics-ui";
import {
  DAILY_GOAL_OVERLAY_IDS,
  DAILY_GOAL_OVERLAY_LABELS,
  dailyGoalConfigured,
  type DailyGoalOverlayId,
  type DailyGoalOverlayVisibility,
} from "@/lib/analytics/daily-goal-overlay";
import {
  ANALYTICS_GRAPH_IDS,
  GRAPH_PANEL_SHORT_LABELS,
  countVisibleGraphs,
  type AnalyticsGraphId,
  type GraphVisibility,
} from "@/lib/analytics/graph-panels";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import type { AnalyticsTheme } from "@/lib/analytics/preferences";

type GraphVisibilityControlProps = {
  ui: AnalyticsUiClasses;
  theme: AnalyticsTheme;
  graphVisible: GraphVisibility;
  onToggle: (graphId: AnalyticsGraphId, visible: boolean) => void;
  dailyGoals: DailyGoalsPreferences;
  dailyGoalOverlay: DailyGoalOverlayVisibility;
  onToggleDailyGoalOverlay: (overlayId: DailyGoalOverlayId) => void;
};

const fieldsetLegendClass = (ui: AnalyticsUiClasses) =>
  `px-1 text-sm font-medium ${ui.cardTitle}`;

export function GraphVisibilityControl({
  ui,
  theme,
  graphVisible,
  onToggle,
  dailyGoals,
  dailyGoalOverlay,
  onToggleDailyGoalOverlay,
}: GraphVisibilityControlProps) {
  const isDark = theme === "dark";
  const visibleCount = countVisibleGraphs(graphVisible);
  const borderMuted = isDark ? "border-white/10" : "border-zinc-200";

  return (
    <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
      <fieldset className={`rounded-2xl border p-4 ${ui.dateGroup}`}>
        <legend className={fieldsetLegendClass(ui)}>Visible graphs</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ANALYTICS_GRAPH_IDS.map((graphId) => {
            const checked = graphVisible[graphId];
            const disabled = checked && visibleCount <= 1;

            return (
              <label
                key={graphId}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  checked ? ui.dateButtonActive : ui.dateButtonIdle
                } ${borderMuted} ${
                  disabled ? "cursor-not-allowed opacity-70" : ""
                }`}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-zinc-400 text-indigo-500 focus:ring-indigo-500"
                  checked={checked}
                  disabled={disabled}
                  onChange={(event) => onToggle(graphId, event.target.checked)}
                />
                <span>{GRAPH_PANEL_SHORT_LABELS[graphId]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={`rounded-2xl border p-4 ${ui.dateGroup}`}>
        <legend className={fieldsetLegendClass(ui)}>Daily goal on chart</legend>
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label="Show daily goal line"
        >
          {DAILY_GOAL_OVERLAY_IDS.map((overlayId) => {
            const configured = dailyGoalConfigured(dailyGoals, overlayId);
            const active = dailyGoalOverlay[overlayId];

            return (
              <label
                key={overlayId}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${borderMuted} ${
                  !configured
                    ? `cursor-not-allowed ${ui.goalOverlayButtonDisabled}`
                    : `cursor-pointer ${active ? ui.goalOverlayButtonActive : ui.goalOverlayButtonIdle}`
                }`}
                title={
                  configured
                    ? undefined
                    : "Turn on this daily goal on your dashboard first"
                }
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-zinc-400 text-indigo-500 focus:ring-indigo-500 disabled:cursor-not-allowed"
                  checked={configured && active}
                  disabled={!configured}
                  onChange={() => onToggleDailyGoalOverlay(overlayId)}
                />
                <span>{DAILY_GOAL_OVERLAY_LABELS[overlayId]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}