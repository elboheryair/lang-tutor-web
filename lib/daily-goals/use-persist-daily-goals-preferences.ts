"use client";

import { saveDailyGoalsPreferences } from "@/app/(authenticated)/dashboard/actions";
import {
  normalizeDailyGoalsPreferences,
  type DailyGoalsPreferences,
} from "@/lib/daily-goals/preferences";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

export function usePersistDailyGoalsPreferences(
  initialPreferences: DailyGoalsPreferences,
) {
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

  return { preferences, patch, isPending, error };
}