"use client";

import { fetchHomeGoalCalendarMonth } from "@/app/(authenticated)/dashboard/actions";
import {
  overallStatusLabel,
  type DailyGoalDayStatus,
  type DailyGoalOverallStatus,
} from "@/lib/daily-goals/day-status";
import { formatHomeGoalCalendarDayHeading } from "@/lib/daily-goals/home-calendar-format";
import {
  addMonthsToMonthStart,
  homeGoalCalendarMonthNavigation,
  isDateInMonth,
} from "@/lib/daily-goals/home-calendar-range";
import { localActivityDate } from "@/lib/analytics/activity-date";
import type { DailyGoalsPreferences } from "@/lib/daily-goals/preferences";
import type { LearningLanguageCode } from "@/lib/languages";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

type HomeGoalCalendarProps = {
  monthLabel: string;
  monthStart: string;
  monthEnd: string;
  dayStatuses: DailyGoalDayStatus[];
  dailyGoals: DailyGoalsPreferences;
  languageSelected: boolean;
  languageCode: LearningLanguageCode | null;
  earliestMonthStart: string;
  latestMonthStart: string;
};

function MonthNavButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "previous" | "next";
  disabled: boolean;
  onClick: () => void;
}) {
  const label =
    direction === "previous" ? "Previous month" : "Next month";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 text-zinc-200 transition hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-400 disabled:cursor-not-allowed disabled:border-white/5 disabled:text-zinc-600 disabled:hover:bg-transparent disabled:hover:text-zinc-600"
    >
      <svg
        aria-hidden
        className="h-4 w-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
      >
        {direction === "previous" ? (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 19l-7-7 7-7"
          />
        ) : (
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 5l7 7-7 7"
          />
        )}
      </svg>
    </button>
  );
}

function cellTone(overall: DailyGoalOverallStatus, inMonth: boolean): string {
  if (!inMonth) {
    return "border-transparent bg-transparent text-zinc-600";
  }
  switch (overall) {
    case "all":
      return "border-emerald-500/50 bg-emerald-500/15 text-emerald-100";
    case "partial":
      return "border-amber-400/45 bg-amber-400/10 text-amber-50";
    case "none":
      return "border-white/10 bg-zinc-950/30 text-zinc-300";
    case "no_active_goals":
      return "border-white/10 bg-zinc-950/20 text-zinc-400";
  }
}

function DayTooltip({ status }: { status: DailyGoalDayStatus }) {
  return (
  <div
    className="pointer-events-none absolute bottom-[calc(100%+0.35rem)] left-1/2 z-50 w-[min(11rem,calc(100vw-2rem))] -translate-x-1/2 rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-2 text-left text-xs shadow-lg"
    role="tooltip"
  >
    <p className="font-medium text-zinc-100">
      {formatHomeGoalCalendarDayHeading(status.date)}
    </p>
    <p className="mt-0.5 text-[0.68rem] text-zinc-400">
      {overallStatusLabel(status.overall)}
    </p>
    {status.goals.length > 0 ? (
      <ul className="mt-2 space-y-1">
        {status.goals.map((goal) => (
          <li
            key={goal.id}
            className="flex items-center justify-between gap-2 text-zinc-300"
          >
            <span className="flex items-center gap-1.5">
              <span
                className={`inline-flex w-3.5 justify-center tabular-nums ${
                  goal.met ? "text-emerald-400" : "text-zinc-500"
                }`}
                aria-hidden
              >
                {goal.met ? "✓" : "–"}
              </span>
              {goal.label}
            </span>
            <span className="shrink-0 text-[0.65rem] text-zinc-500">
              {goal.currentLabel}/{goal.targetLabel}
            </span>
          </li>
        ))}
      </ul>
    ) : (
      <p className="mt-2 text-[0.68rem] text-zinc-500">
        Turn on daily goals below to track progress.
      </p>
    )}
  </div>
  );
}

export function HomeGoalCalendar({
  monthLabel,
  monthStart,
  monthEnd,
  dayStatuses,
  dailyGoals,
  languageSelected,
  languageCode,
  earliestMonthStart,
  latestMonthStart,
}: HomeGoalCalendarProps) {
  const sectionId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const today = useMemo(() => localActivityDate(), []);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [view, setView] = useState({
    monthLabel,
    monthStart,
    monthEnd,
    dayStatuses,
  });

  const { canGoPrevious, canGoNext } = homeGoalCalendarMonthNavigation(
    view.monthStart,
    earliestMonthStart,
    latestMonthStart,
  );

  const changeMonth = useCallback(
    (deltaMonths: -1 | 1) => {
      if (!languageCode) return;
      if (deltaMonths === -1 && !canGoPrevious) return;
      if (deltaMonths === 1 && !canGoNext) return;

      const targetMonthStart = addMonthsToMonthStart(view.monthStart, deltaMonths);
      setFetchError(null);
      startTransition(() => {
        void (async () => {
          const result = await fetchHomeGoalCalendarMonth(
            targetMonthStart,
            languageCode,
          );
          if (!result.ok) {
            setFetchError(result.error);
            return;
          }
          setView({
            monthLabel: result.monthLabel,
            monthStart: result.monthStart,
            monthEnd: result.monthEnd,
            dayStatuses: result.dayStatuses,
          });
          setSelectedDate(null);
          setHoveredDate(null);
          setFocusedDate(null);
        })();
      });
    },
    [
      canGoNext,
      canGoPrevious,
      languageCode,
      view.monthStart,
    ],
  );

  const statusByDate = useMemo(
    () => new Map(view.dayStatuses.map((row) => [row.date, row])),
    [view.dayStatuses],
  );

  const tooltipDate = hoveredDate ?? focusedDate ?? selectedDate;
  const tooltipStatus = tooltipDate ? statusByDate.get(tooltipDate) ?? null : null;

  const toggleSelect = useCallback((date: string) => {
    setSelectedDate((current) => (current === date ? null : date));
  }, []);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setSelectedDate(null);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const hasActiveGoals =
    dailyGoals.linesEnabled ||
    dailyGoals.wordsEnabled ||
    dailyGoals.timeEnabled;

  return (
    <section
      ref={rootRef}
      className="mt-10 w-full rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={`${sectionId}-heading`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id={`${sectionId}-heading`}
            className="text-lg font-semibold text-white"
          >
            Goal calendar
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            {languageSelected
              ? "Daily goal results for your learning language."
              : "Choose a learning language above to see goal history."}
          </p>
        </div>
        <div
          className="flex items-center gap-2"
          aria-live="polite"
          aria-busy={isPending}
        >
          <MonthNavButton
            direction="previous"
            disabled={!languageSelected || !canGoPrevious || isPending}
            onClick={() => changeMonth(-1)}
          />
          <p className="min-w-[9.5rem] text-center text-sm font-medium text-indigo-200">
            {view.monthLabel}
          </p>
          <MonthNavButton
            direction="next"
            disabled={!languageSelected || !canGoNext || isPending}
            onClick={() => changeMonth(1)}
          />
        </div>
      </div>

      {fetchError ? (
        <p className="mt-4 text-sm text-amber-200/90" role="alert">
          {fetchError}
        </p>
      ) : null}

      {!languageSelected ? (
        <p className="mt-6 text-sm text-zinc-500">
          Pick a language in the selector above to load your calendar.
        </p>
      ) : (
        <>
          <div
            className="mt-6 grid grid-cols-7 gap-1 text-center text-[0.65rem] font-medium uppercase tracking-wide text-zinc-500"
            aria-hidden
          >
            {WEEKDAY_LABELS.map((label) => (
              <span key={label}>{label}</span>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {view.dayStatuses.map((status) => {
              const inMonth = isDateInMonth(
                status.date,
                view.monthStart,
                view.monthEnd,
              );
              const dayNum = Number(status.date.slice(8, 10));
              const isToday = status.date === today;
              const isSelected = selectedDate === status.date;
              const showTooltip =
                tooltipStatus?.date === status.date && inMonth;

              return (
                <div key={status.date} className="relative min-w-0">
                  {showTooltip && tooltipStatus ? (
                    <DayTooltip status={tooltipStatus} />
                  ) : null}
                  <button
                    type="button"
                    disabled={!inMonth}
                    onClick={() => inMonth && toggleSelect(status.date)}
                    onMouseEnter={() => inMonth && setHoveredDate(status.date)}
                    onMouseLeave={() => setHoveredDate(null)}
                    onFocus={() => inMonth && setFocusedDate(status.date)}
                    onBlur={() => setFocusedDate(null)}
                    aria-pressed={isSelected}
                    aria-label={
                      inMonth
                        ? `${formatHomeGoalCalendarDayHeading(status.date)}, ${overallStatusLabel(status.overall)}`
                        : undefined
                    }
                    className={[
                      "relative flex h-10 w-full min-w-0 flex-col items-center justify-center rounded-lg border text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-400 disabled:cursor-default",
                      cellTone(status.overall, inMonth),
                      isToday && inMonth
                        ? "ring-1 ring-indigo-400/70 ring-offset-1 ring-offset-zinc-950"
                        : "",
                      isSelected && inMonth
                        ? "outline outline-1 outline-indigo-300/80"
                        : "",
                    ].join(" ")}
                  >
                    <span className="tabular-nums">{inMonth ? dayNum : ""}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {!hasActiveGoals && (
            <p className="mt-4 text-xs text-zinc-500">
              No daily goals are enabled yet—configure them below to see met/unmet
              markers here.
            </p>
          )}
        </>
      )}
    </section>
  );
}