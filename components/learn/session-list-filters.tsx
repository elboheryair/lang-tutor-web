"use client";

import {
  SESSION_STATUS_FILTERS,
  SESSION_TIME_RANGE_FILTERS,
  sessionStatusLabel,
  sessionTimeRangeLabel,
  type SessionStatusFilter,
  type SessionTimeRangeFilter,
} from "@/lib/session-filters";

type SessionListFiltersProps = {
  activeStatuses: ReadonlySet<SessionStatusFilter>;
  timeRange: SessionTimeRangeFilter;
  onToggleStatus: (status: SessionStatusFilter) => void;
  onTimeRangeChange: (range: SessionTimeRangeFilter) => void;
};

function filterButtonClass(active: boolean): string {
  return `rounded-lg px-3 py-1.5 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
    active
      ? "border border-indigo-400/50 bg-indigo-500/25 text-indigo-100"
      : "border border-white/15 bg-transparent text-zinc-400 hover:border-white/25 hover:text-zinc-200"
  }`;
}

export function SessionListFilters({
  activeStatuses,
  timeRange,
  onToggleStatus,
  onTimeRangeChange,
}: SessionListFiltersProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Status
        </p>
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by session status"
        >
          {SESSION_STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={activeStatuses.has(status)}
              onClick={() => onToggleStatus(status)}
              className={filterButtonClass(activeStatuses.has(status))}
            >
              {sessionStatusLabel(status)}
            </button>
          ))}
        </div>
      </div>

      <div className="hidden h-10 w-px bg-white/10 sm:block" aria-hidden />

      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          Time range
        </p>
        <div
          className="mt-2 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by time range"
        >
          {SESSION_TIME_RANGE_FILTERS.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={timeRange === range}
              onClick={() => onTimeRangeChange(range)}
              className={filterButtonClass(timeRange === range)}
            >
              {sessionTimeRangeLabel(range)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}