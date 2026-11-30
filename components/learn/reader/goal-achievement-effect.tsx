"use client";

import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";
import { useEffect, useRef, type ReactNode } from "react";

type GoalAchievementEffectProps = {
  active: boolean;
  children: ReactNode;
  className?: string;
  variant: ReaderDailyGoalId;
};

/** Applies a one-shot border-color celebration to `.reader-goal-border-target` children. */
export function GoalAchievementEffect({
  active,
  children,
  className = "",
  variant,
}: GoalAchievementEffectProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;
    const host = hostRef.current;
    if (!host) return;

    const targets = host.querySelectorAll<HTMLElement>(
      ".reader-goal-border-target",
    );

    for (const target of targets) {
      target.classList.remove("reader-goal-border-celebrate-armed");
      void target.offsetWidth;
      target.classList.add("reader-goal-border-celebrate-armed");
    }
  }, [active]);

  useEffect(() => {
    if (active) return;
    const host = hostRef.current;
    if (!host) return;
    for (const target of host.querySelectorAll<HTMLElement>(
      ".reader-goal-border-target",
    )) {
      target.classList.remove("reader-goal-border-celebrate-armed");
    }
  }, [active]);

  return (
    <div
      ref={hostRef}
      className={className}
      data-goal-border-celebrate={active ? variant : undefined}
    >
      {children}
    </div>
  );
}