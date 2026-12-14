"use client";

import React, { useState } from "react";

export interface CaseStudyVideoPlayerProps {
  clips: string[];
  title: string;
}

function formatClipLabel(clipPath: string, index: number): string {
  const base = clipPath.replace(/^\/+/, "").replace(/\.mp4$/i, "");
  if (index === 0) return "01 · Main Demo";
  const cleaned = base
    .replace(/^fdi-call-?/i, "")
    .replace(/-/g, " ")
    .trim();
  const formatted = cleaned
    ? cleaned.replace(/\b\w/g, (char) => char.toUpperCase())
    : `Clip ${index + 1}`;
  return `${String(index + 1).padStart(2, "0")} · ${formatted}`;
}

export function CaseStudyVideoPlayer({
  clips,
  title,
}: CaseStudyVideoPlayerProps): React.JSX.Element {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeClip = clips[activeIndex] ?? clips[0];

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-[16px] border border-border bg-[#0c0e14] shadow-sm">
        <video
          key={activeClip}
          src={activeClip}
          controls
          playsInline
          preload="metadata"
          aria-label={`${title} — ${formatClipLabel(activeClip, activeIndex)}`}
          className="aspect-video w-full bg-[#0c0e14] object-contain"
        />
      </div>

      <div
        role="tablist"
        aria-label="Project demo clips"
        className="flex flex-wrap items-center gap-2"
      >
        {clips.map((clip, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={clip}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveIndex(idx)}
              data-cursor="play"
              className={`rounded-full border px-3.5 py-1.5 font-mono text-xs tracking-wider uppercase transition-colors ${
                isSelected
                  ? "border-[#1a2ffb] bg-[#1a2ffb] text-white"
                  : "border-border bg-[#f4f7fb] text-[#39404d] hover:border-[#0e1015]/40 hover:text-[#0e1015]"
              }`}
            >
              {formatClipLabel(clip, idx)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
