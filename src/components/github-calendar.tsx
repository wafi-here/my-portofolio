"use client";

import { useState } from "react";
import { ActivityCalendar } from "react-activity-calendar";
import "react-activity-calendar/tooltips.css";
import type { ContributionDay } from "@/lib/github";

interface GitHubHeatmapProps {
  years: number[];
  calendars: Record<string, ContributionDay[]>;
}

interface ActivityItem {
  date: string;
  count: number;
  level: number;
}

function formatContributionDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function GitHubHeatmap({ years, calendars }: GitHubHeatmapProps) {
  const [selectedKey, setSelectedKey] = useState<string>("last");
  const activeData = calendars[selectedKey] ?? calendars.last ?? [];

  if (activeData.length === 0) return null;

  const tabs = [
    { key: "last", label: "Last year" },
    ...years.map((y) => ({ key: String(y), label: String(y) })),
  ];

  return (
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          Hover any day for exact date &amp; count
        </span>

        <div className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => {
            const active = selectedKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSelectedKey(tab.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full overflow-x-auto pt-1">
        <ActivityCalendar
          data={activeData}
          colorScheme="light"
          showWeekdayLabels
          blockSize={12}
          blockMargin={4}
          labels={{
            totalCount:
              selectedKey === "last"
                ? "{{count}} contributions in the last year"
                : `{{count}} contributions in ${selectedKey}`,
          }}
          theme={{
            light: ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
          }}
          tooltips={{
            activity: {
              text: (activity: ActivityItem) =>
                `${activity.count} ${
                  activity.count === 1 ? "contribution" : "contributions"
                } on ${formatContributionDate(activity.date)}`,
            },
          }}
        />
      </div>
    </div>
  );
}