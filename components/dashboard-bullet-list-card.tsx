"use client";

import type { ReactNode } from "react";

type DashboardBulletListCardProps = {
  direction: "ltr" | "rtl";
  headingId: string;
  title: string;
  animateTitle: boolean;
  subtitle?: string;
  subtitleId?: string;
  items: { title: string; body: string }[];
  renderTitle: (text: string) => ReactNode;
};

export function DashboardBulletListCard({
  direction,
  headingId,
  title,
  animateTitle,
  subtitle,
  subtitleId,
  items,
  renderTitle,
}: DashboardBulletListCardProps) {
  const titleNode = animateTitle ? renderTitle(title) : title;

  return (
    <div className="flex min-h-[20rem] flex-col" dir={direction}>
      <h2 id={headingId} className="text-lg font-semibold text-white">
        {titleNode}
      </h2>
      {subtitle && subtitleId ? (
        <p id={subtitleId} className="mt-2 text-sm text-zinc-400">
          {subtitle}
        </p>
      ) : (
        <div className="mt-2 h-[1.25rem]" aria-hidden />
      )}

      <ol className="mt-5 flex flex-1 flex-col justify-center gap-4">
        {items.map((item, index) => (
          <li
            key={item.title}
            className={`flex gap-3 text-sm leading-relaxed ${
              direction === "rtl" ? "flex-row-reverse text-right" : ""
            }`}
          >
            <span
              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200"
              aria-hidden
            >
              {index + 1}
            </span>
            <p className="min-w-0 text-zinc-300">
              <span className="font-medium text-zinc-100">{item.title}:</span>{" "}
              {item.body}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}