"use client";

import { DashboardBulletListCard } from "@/components/dashboard-bullet-list-card";
import { useInterfaceLanguage } from "@/components/interface-language-provider";
import { TypewriterText } from "@/components/typewriter-text";
import { getPhilosophyContent } from "@/lib/ui-language";

type PhilosophyCardContentProps = {
  headingId: string;
  subtitleId: string;
  animateTitle?: boolean;
};

export function PhilosophyCardContent({
  headingId,
  subtitleId,
  animateTitle = true,
}: PhilosophyCardContentProps) {
  const { language, direction } = useInterfaceLanguage();
  const content = getPhilosophyContent(language);

  return (
    <DashboardBulletListCard
      direction={direction}
      headingId={headingId}
      title={content.title}
      animateTitle={animateTitle}
      subtitle={content.subtitle}
      subtitleId={subtitleId}
      items={content.beliefs}
      renderTitle={(text) => <TypewriterText text={text} />}
    />
  );
}