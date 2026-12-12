"use client";

import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";
import { useEffect, useState, type ReactNode } from "react";

type GoalAchievementEffectProps = {
  active: boolean;
  variant: ReaderDailyGoalId;
  children: ReactNode;
  className?: string;
  cornerRadius?: number | "pill";
};

function roundedClassFor(cornerRadius: number | "pill"): string {
  return cornerRadius === "pill" ? "rounded-full" : "rounded-lg";
}

/** Clockwise frame glow fill via border-masked conic gradient (no moving objects). */
export function GoalAchievementEffect({
  active,
  variant,
  children,
  className = "",
  cornerRadius = 8,
}: GoalAchievementEffectProps) {
  const [runKey, setRunKey] = useState(0);
  const rounded = roundedClassFor(cornerRadius);

  useEffect(() => {
    if (active) {
      setRunKey((key) => key + 1);
    }
  }, [active]);

  return (
    <div
      className={`reader-goal-frame-fill-host relative overflow-visible ${className}`}
    >
      {children}
      {active && (
        <>
          <span
            key={`${runKey}-halo`}
            aria-hidden
            data-variant={variant}
            className={`reader-goal-frame-fill-ring reader-goal-frame-fill-ring--halo ${rounded}`}
          />
          <span
            key={`${runKey}-core`}
            aria-hidden
            data-variant={variant}
            className={`reader-goal-frame-fill-ring reader-goal-frame-fill-ring--core ${rounded}`}
          />
        </>
      )}
    </div>
  );
}