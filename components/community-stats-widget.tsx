"use client";

import { TypewriterText } from "@/components/typewriter-text";
import type { CommunityWordsDay } from "@/lib/community-stats";
import { useId, useMemo } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type CommunityStatsWidgetProps = {
  days: CommunityWordsDay[];
  totalWords: number;
  /** Renders without outer card chrome (for rotating dashboard slot). */
  embedded?: boolean;
  headingId?: string;
  /** When false, show the title immediately (inactive carousel slide). */
  animateTitle?: boolean;
  /** Change to remount the chart and replay the draw animation. */
  chartReplayKey?: number;
};

function formatAxisDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatWordCount(value: number): string {
  return new Intl.NumberFormat().format(value);
}

export function CommunityStatsWidget({
  days,
  totalWords,
  embedded = false,
  headingId: headingIdProp,
  animateTitle = true,
  chartReplayKey = 0,
}: CommunityStatsWidgetProps) {
  const generatedHeadingId = useId();
  const headingId = headingIdProp ?? generatedHeadingId;
  const gradientId = useId().replace(/:/g, "");

  const chartData = useMemo(
    () =>
      days.map((row) => ({
        date: row.date,
        daily: row.wordsRead,
        cumulative: row.cumulativeWords,
      })),
    [days],
  );

  const body = (
    <>
      <h2 id={headingId} className="text-lg font-semibold text-white">
        {animateTitle ? (
          <TypewriterText text="We are in numbers" />
        ) : (
          "We are in numbers"
        )}
      </h2>
      <p className="mt-2 text-sm text-zinc-400">
        What our global community has read together this week
      </p>

      <p className="mt-4 text-3xl font-semibold tracking-tight text-indigo-100">
        {formatWordCount(totalWords)}
        <span className="ml-2 text-sm font-medium text-zinc-500">words total</span>
      </p>

      <div className="mt-6 h-52 w-full min-w-0">
        <ResponsiveContainer
          key={chartReplayKey}
          width="100%"
          height="100%"
        >
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.45} />
                <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={formatAxisDate}
              stroke="#a1a1aa"
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              minTickGap={20}
            />
            <YAxis
              allowDecimals={false}
              stroke="#a1a1aa"
              tick={{ fill: "#a1a1aa", fontSize: 11 }}
              width={40}
              tickFormatter={(value: number) =>
                value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)
              }
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#18181b",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#fafafa",
                borderRadius: "0.75rem",
              }}
              formatter={(value, name) => {
                const label = name === "cumulative" ? "Cumulative" : "That day";
                return [formatWordCount(Number(value)), label];
              }}
              labelFormatter={(label) =>
                new Date(`${label}T00:00:00`).toLocaleDateString(undefined, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })
              }
            />
            <Area
              type="monotone"
              dataKey="cumulative"
              stroke="#818cf8"
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              name="cumulative"
              isAnimationActive
              animationDuration={1200}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </>
  );

  if (embedded) {
    return <div className="min-h-[20rem] w-full">{body}</div>;
  }

  return (
    <section
      className="w-full rounded-2xl border border-white/10 bg-white/5 p-6"
      aria-labelledby={headingId}
    >
      {body}
    </section>
  );
}