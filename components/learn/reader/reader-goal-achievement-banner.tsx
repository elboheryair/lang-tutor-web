"use client";

import { useInterfaceLanguage } from "@/components/interface-language-provider";
import type { ReaderGoalAchievementBanner } from "@/lib/daily-goals/reader-achievement-copy";
import { readerGoalAchievementMessage } from "@/lib/daily-goals/reader-achievement-copy";

type ReaderGoalAchievementBannerProps = {
  banner: ReaderGoalAchievementBanner | null;
  isDark: boolean;
};

export function ReaderGoalAchievementBannerSlot({
  banner,
  isDark,
}: ReaderGoalAchievementBannerProps) {
  const { language } = useInterfaceLanguage();

  if (!banner) {
    return null;
  }

  const message = readerGoalAchievementMessage(language, banner);

  return (
    <div
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center px-4 pt-3"
      role="status"
      aria-live="polite"
    >
      <p
        className={`reader-goal-achievement-banner max-w-md rounded-full border px-4 py-2 text-center text-sm font-medium shadow-md ${
          isDark
            ? "border-indigo-400/40 bg-indigo-950/90 text-indigo-100"
            : "border-indigo-300/80 bg-indigo-50/95 text-indigo-900"
        }`}
      >
        {message}
      </p>
    </div>
  );
}