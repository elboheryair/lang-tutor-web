import type { ReaderDailyGoalId } from "@/lib/daily-goals/reader-progress";
import type { UiLanguageCode } from "@/lib/ui-language";

export type ReaderGoalAchievementBanner =
  | { kind: "all" }
  | { kind: "single"; goalId: ReaderDailyGoalId };

type Copy = {
  lines: string;
  words: string;
  time: string;
  all: string;
};

const COPY_EN: Copy = {
  lines: "Lines goal achieved — keep going!",
  words: "Words goal achieved — keep going!",
  time: "Time goal achieved — keep going!",
  all: "All daily goals achieved — great work, keep going!",
};

const COPY_HE: Copy = {
  lines: "יעד השורות הושג — המשיכו כך!",
  words: "יעד המילים הושג — המשיכו כך!",
  time: "יעד הזמן הושג — המשיכו כך!",
  all: "כל היעדים היומיים הושגו — עבודה מצוינת, המשיכו!",
};

function copyFor(language: UiLanguageCode): Copy {
  return language === "he" ? COPY_HE : COPY_EN;
}

export function readerGoalAchievementMessage(
  language: UiLanguageCode,
  banner: ReaderGoalAchievementBanner,
): string {
  const copy = copyFor(language);
  if (banner.kind === "all") {
    return copy.all;
  }
  return copy[banner.goalId];
}