"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type DashboardHomeColumnsProps = {
  language: ReactNode;
  stats: ReactNode;
};

export function DashboardHomeColumns({
  language,
  stats,
}: DashboardHomeColumnsProps) {
  const languageRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const [statsOffsetPx, setStatsOffsetPx] = useState(0);

  useEffect(() => {
    const wideQuery = window.matchMedia("(min-width: 1024px)");

    const syncBottomAlignment = () => {
      if (!wideQuery.matches) {
        setStatsOffsetPx(0);
        return;
      }

      const languageEl = languageRef.current;
      const statsEl = statsRef.current;
      if (!languageEl || !statsEl) {
        setStatsOffsetPx(0);
        return;
      }

      const languageHeight = languageEl.getBoundingClientRect().height;
      const statsHeight = statsEl.getBoundingClientRect().height;
      setStatsOffsetPx(languageHeight - statsHeight);
    };

    const observer = new ResizeObserver(syncBottomAlignment);
    if (languageRef.current) observer.observe(languageRef.current);
    if (statsRef.current) observer.observe(statsRef.current);

    wideQuery.addEventListener("change", syncBottomAlignment);
    syncBottomAlignment();

    return () => {
      wideQuery.removeEventListener("change", syncBottomAlignment);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2 lg:items-start">
      <div ref={languageRef}>{language}</div>
      <div
        ref={statsRef}
        className="min-w-0"
        style={
          statsOffsetPx !== 0 ? { marginTop: statsOffsetPx } : undefined
        }
      >
        {stats}
      </div>
    </div>
  );
}