"use client";

import { CommunityStatsWidget } from "@/components/community-stats-widget";
import { useInterfaceLanguage } from "@/components/interface-language-provider";
import { PhilosophyCardContent } from "@/components/philosophy-card-content";
import { RecommendedSiteUseCardContent } from "@/components/recommended-site-use-card-content";
import type { CommunityWordsDay } from "@/lib/community-stats";
import { getDashboardCarouselSlideLabels } from "@/lib/ui-language";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";

const AUTO_ROTATE_MS = 9_000;

type DashboardStatsRotatingCardProps = {
  days: CommunityWordsDay[];
  totalWords: number;
};

function ChevronIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      className="text-zinc-300"
    >
      <path
        d={direction === "prev" ? "M10 3L5 8l5 5" : "M6 3l5 5-5 5"}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DashboardStatsRotatingCard({
  days,
  totalWords,
}: DashboardStatsRotatingCardProps) {
  const { language } = useInterfaceLanguage();
  const slideLabels = useMemo(
    () => getDashboardCarouselSlideLabels(language),
    [language],
  );
  const slideCount = slideLabels.length;

  const baseId = useId();
  const statsHeadingId = `${baseId}-stats-heading`;
  const philosophyHeadingId = `${baseId}-philosophy-heading`;
  const philosophySubtitleId = `${baseId}-philosophy-subtitle`;
  const recommendedHeadingId = `${baseId}-recommended-heading`;
  const recommendedSubtitleId = `${baseId}-recommended-subtitle`;

  const [activeIndex, setActiveIndex] = useState(0);
  const [chartReplayKey, setChartReplayKey] = useState(0);
  const previousSlideRef = useRef(0);
  const [hovered, setHovered] = useState(false);
  const [pauseUntil, setPauseUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const paused = hovered || pauseUntil > now;

  const bumpManualPause = useCallback(() => {
    setPauseUntil(Date.now() + AUTO_ROTATE_MS);
    setNow(Date.now());
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const next =
        ((index % slideCount) + slideCount) % slideCount;
      setActiveIndex(next);
      bumpManualPause();
    },
    [bumpManualPause, slideCount],
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (activeIndex === 0 && previousSlideRef.current !== 0) {
      setChartReplayKey((key) => key + 1);
    }
    previousSlideRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    if (!paused || pauseUntil === 0) return;

    const remaining = pauseUntil - Date.now();
    if (remaining <= 0) {
      setPauseUntil(0);
      setNow(Date.now());
      return;
    }

    const timer = window.setTimeout(() => {
      setPauseUntil(0);
      setNow(Date.now());
    }, remaining);

    return () => window.clearTimeout(timer);
  }, [paused, pauseUntil]);

  useEffect(() => {
    if (paused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slideCount);
    }, AUTO_ROTATE_MS);

    return () => window.clearInterval(timer);
  }, [paused, activeIndex, slideCount]);

  const sectionLabelledBy =
    activeIndex === 0
      ? statsHeadingId
      : activeIndex === 1
        ? philosophyHeadingId
        : recommendedHeadingId;

  const slideClass = (isActive: boolean, enterFrom: "left" | "right") =>
    [
      "col-start-1 row-start-1 min-w-0 transition-all duration-500 ease-in-out motion-reduce:transition-none",
      isActive
        ? "z-10 translate-x-0 opacity-100"
        : [
            "pointer-events-none z-0 opacity-0",
            enterFrom === "left" ? "-translate-x-3" : "translate-x-3",
          ].join(" "),
    ].join(" ");

  return (
    <section
      className="w-full rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={sectionLabelledBy}
      aria-roledescription="carousel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setPauseUntil(0);
        setNow(Date.now());
      }}
    >
      <div className="grid [&>*]:col-start-1 [&>*]:row-start-1">
        <div
          className={slideClass(activeIndex === 0, "right")}
          aria-hidden={activeIndex !== 0}
        >
          <CommunityStatsWidget
            days={days}
            totalWords={totalWords}
            embedded
            headingId={statsHeadingId}
            animateTitle={activeIndex === 0}
            chartReplayKey={chartReplayKey}
          />
        </div>

        <div
          className={slideClass(activeIndex === 1, "left")}
          aria-hidden={activeIndex !== 1}
        >
          <PhilosophyCardContent
            headingId={philosophyHeadingId}
            subtitleId={philosophySubtitleId}
            animateTitle={activeIndex === 1}
          />
        </div>

        <div
          className={slideClass(activeIndex === 2, "left")}
          aria-hidden={activeIndex !== 2}
        >
          <RecommendedSiteUseCardContent
            headingId={recommendedHeadingId}
            subtitleId={recommendedSubtitleId}
            animateTitle={activeIndex === 2}
          />
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        Showing {slideLabels[activeIndex]}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:bg-white/5 hover:text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          aria-label="Previous highlight"
        >
          <ChevronIcon direction="prev" />
        </button>

        <div
          className="flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Choose highlight"
        >
          {slideLabels.map((label, index) => (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={activeIndex === index}
              aria-label={label}
              onClick={() => goTo(index)}
              className={`h-2 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
                activeIndex === index
                  ? "w-6 bg-indigo-400"
                  : "w-2 bg-zinc-600 hover:bg-zinc-500"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={goNext}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition hover:border-white/20 hover:bg-white/5 hover:text-zinc-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
          aria-label="Next highlight"
        >
          <ChevronIcon direction="next" />
        </button>
      </div>
    </section>
  );
}