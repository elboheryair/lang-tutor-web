import { sessionMeetsFinishedThreshold } from "@/lib/session-progress-style";
import type { UserDocumentSummary } from "@/lib/user-documents";

export type SessionStatusFilter = "open" | "locked" | "finished";
export type SessionTimeRangeFilter = "week" | "month" | "always";

export const SESSION_STATUS_FILTERS: SessionStatusFilter[] = [
  "open",
  "locked",
  "finished",
];

export const SESSION_TIME_RANGE_FILTERS: SessionTimeRangeFilter[] = [
  "week",
  "month",
  "always",
];

const STATUS_LABELS: Record<SessionStatusFilter, string> = {
  open: "Open",
  locked: "Locked",
  finished: "Finished",
};

const TIME_RANGE_LABELS: Record<SessionTimeRangeFilter, string> = {
  week: "Week",
  month: "Month",
  always: "Always",
};

export function sessionStatusLabel(status: SessionStatusFilter): string {
  return STATUS_LABELS[status];
}

export function sessionTimeRangeLabel(range: SessionTimeRangeFilter): string {
  return TIME_RANGE_LABELS[range];
}

/** Unlocked sessions (any progress, including 100%). */
export function sessionMatchesOpen(document: UserDocumentSummary): boolean {
  return !document.session_locked;
}

/** Locked and read at least 90%. */
export function sessionMatchesFinished(document: UserDocumentSummary): boolean {
  return (
    document.session_locked &&
    sessionMeetsFinishedThreshold(document.last_position)
  );
}

/** Locked but below 90% progress. */
export function sessionMatchesLocked(document: UserDocumentSummary): boolean {
  return (
    document.session_locked &&
    !sessionMeetsFinishedThreshold(document.last_position)
  );
}

/** Single exclusive bucket — mirrors the three matchers above. */
export function sessionPrimaryStatus(
  document: UserDocumentSummary,
): SessionStatusFilter {
  if (sessionMatchesOpen(document)) return "open";
  if (sessionMatchesFinished(document)) return "finished";
  return "locked";
}

export function sessionMatchesStatusFilters(
  document: UserDocumentSummary,
  activeStatuses: ReadonlySet<SessionStatusFilter>,
): boolean {
  if (activeStatuses.size === 0) {
    return false;
  }

  return (
    (activeStatuses.has("locked") && sessionMatchesLocked(document)) ||
    (activeStatuses.has("finished") && sessionMatchesFinished(document)) ||
    (activeStatuses.has("open") && sessionMatchesOpen(document))
  );
}

function mockDoc(
  partial: Pick<UserDocumentSummary, "session_locked" | "last_position"> & {
    id?: string;
  },
): UserDocumentSummary {
  return {
    id: partial.id ?? `test-${partial.session_locked}-${partial.last_position}`,
    user_id: "test",
    language: "en",
    title: "Test",
    source_type: "pasted_text",
    completion_report: null,
    created_at: new Date(0).toISOString(),
    updated_at: new Date(0).toISOString(),
    ...partial,
  };
}

/** Dev-only invariant checks for mutually exclusive status filters. */
export function runSessionFilterSelfCheck(): void {
  const fixtures: UserDocumentSummary[] = [
    mockDoc({ session_locked: true, last_position: 100 }),
    mockDoc({ session_locked: true, last_position: 90 }),
    mockDoc({ session_locked: true, last_position: 89 }),
    mockDoc({ session_locked: true, last_position: 40 }),
    mockDoc({ session_locked: false, last_position: 100 }),
    mockDoc({ session_locked: false, last_position: 10 }),
  ];

  for (const document of fixtures) {
    const matchCount = [
      sessionMatchesLocked(document),
      sessionMatchesFinished(document),
      sessionMatchesOpen(document),
    ].filter(Boolean).length;

    if (matchCount !== 1) {
      throw new Error(
        `Session filter overlap: locked=${document.session_locked} progress=${document.last_position} matched ${matchCount} categories`,
      );
    }

    const primary = sessionPrimaryStatus(document);
    if (
      (primary === "locked" && !sessionMatchesLocked(document)) ||
      (primary === "finished" && !sessionMatchesFinished(document)) ||
      (primary === "open" && !sessionMatchesOpen(document))
    ) {
      throw new Error(
        `sessionPrimaryStatus disagrees with matchers for progress=${document.last_position}`,
      );
    }
  }

  const unlockedRead = mockDoc({
    id: "unlocked-100",
    session_locked: false,
    last_position: 100,
  });
  if (
    !sessionMatchesOpen(unlockedRead) ||
    sessionMatchesFinished(unlockedRead) ||
    sessionMatchesLocked(unlockedRead)
  ) {
    throw new Error("Expected unlocked 100% to match Open only");
  }

  const lockedComplete = mockDoc({
    id: "locked-95",
    session_locked: true,
    last_position: 95,
  });
  if (
    !sessionMatchesFinished(lockedComplete) ||
    sessionMatchesLocked(lockedComplete)
  ) {
    throw new Error("Expected locked ≥90% to match Finished only");
  }

  const lockedPartial = mockDoc({
    id: "locked-50",
    session_locked: true,
    last_position: 50,
  });
  if (
    !sessionMatchesLocked(lockedPartial) ||
    sessionMatchesFinished(lockedPartial)
  ) {
    throw new Error("Expected locked <90% to match Locked only");
  }

  if (
    !filterSavedDocuments(
      [unlockedRead, lockedComplete],
      new Set(["open"]),
      "always",
    ).some((d) => d.id === unlockedRead.id)
  ) {
    throw new Error("Open filter must include unlocked sessions at 100%");
  }

  if (
    filterSavedDocuments(
      [unlockedRead, lockedComplete],
      new Set(["finished"]),
      "always",
    ).some((d) => d.id === unlockedRead.id)
  ) {
    throw new Error("Finished filter must not include unlocked sessions");
  }

  if (
    !filterSavedDocuments(
      [lockedPartial, lockedComplete],
      new Set(["locked"]),
      "always",
    ).some((d) => d.id === lockedPartial.id)
  ) {
    throw new Error("Locked filter must include locked sessions below 90%");
  }
}

export function sessionMatchesTimeRange(
  document: UserDocumentSummary,
  range: SessionTimeRangeFilter,
): boolean {
  if (range === "always") {
    return true;
  }

  const updatedMs = new Date(document.updated_at).getTime();
  if (Number.isNaN(updatedMs)) {
    return true;
  }

  const dayMs = 24 * 60 * 60 * 1000;
  const windowMs = (range === "week" ? 7 : 30) * dayMs;
  return updatedMs >= Date.now() - windowMs;
}

export function filterSavedDocuments(
  documents: UserDocumentSummary[],
  activeStatuses: ReadonlySet<SessionStatusFilter>,
  timeRange: SessionTimeRangeFilter,
): UserDocumentSummary[] {
  return documents.filter(
    (document) =>
      sessionMatchesStatusFilters(document, activeStatuses) &&
      sessionMatchesTimeRange(document, timeRange),
  );
}

export function defaultStatusFilterSet(): Set<SessionStatusFilter> {
  return new Set(SESSION_STATUS_FILTERS);
}