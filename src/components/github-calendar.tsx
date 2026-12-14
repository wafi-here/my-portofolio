"use client";

import { GitHubCalendar } from "react-github-calendar";

export function GitHubHeatmap({ username }: { username: string }) {
  if (!username) return null;

  return (
    <div className="w-full overflow-x-auto rounded-xl border bg-card p-4">
      <GitHubCalendar username={username} blockSize={12} blockMargin={4} />
    </div>
  );
}