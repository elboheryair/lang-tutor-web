"use client";

import { DashboardBulletListCard } from "@/components/dashboard-bullet-list-card";
import { useInterfaceLanguage } from "@/components/interface-language-provider";
import { TypewriterText } from "@/components/typewriter-text";
import { getRecommendedSiteUseContent } from "@/lib/ui-language";

type RecommendedSiteUseCardContentProps = {
  headingId: string;
  subtitleId: string;
  animateTitle?: boolean;
};

export function RecommendedSiteUseCardContent({
  headingId,
  subtitleId,
  animateTitle = true,
}: RecommendedSiteUseCardContentProps) {
  const { language, direction } = useInterfaceLanguage();
  const content = getRecommendedSiteUseContent(language);

  return (
    <DashboardBulletListCard
      direction={direction}
      headingId={headingId}
      title={content.title}
      subtitle={content.subtitle}
      subtitleId={subtitleId}
      animateTitle={animateTitle}
      items={content.tips}
      renderTitle={(text) => <TypewriterText text={text} />}
    />
  );
}