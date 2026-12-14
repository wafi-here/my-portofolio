"use client";

import React from "react";
import { HeroPhysics } from "@/components/canvas/HeroPhysics";

function Crosshair({ position }: { position: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 grid h-3.5 w-3.5 place-items-center text-[#5a6475] ${position}`}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 1V11M1 6H11" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

export function HeroFrame({
  totalContributions,
}: {
  totalContributions: number;
}): React.JSX.Element {
  return (
    <section
      aria-label="Introduction"
      className="flex min-h-[calc(100svh-4rem)] flex-col justify-between pt-4 pb-6 md:pb-8"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col justify-between gap-4 px-5 md:px-12">
        <div className="relative flex min-h-[clamp(480px,73svh,680px)] flex-1 flex-col justify-between overflow-hidden rounded-[18px] border border-border bg-[#f4f7fb] p-6 md:p-10">
          <Crosshair position="top-3.5 left-3.5" />
          <Crosshair position="top-3.5 right-3.5" />
          <Crosshair position="bottom-3.5 left-3.5" />
          <Crosshair position="bottom-3.5 right-3.5" />

          {/* Top studio metadata bar */}
          <div className="relative z-30 flex items-center justify-between font-mono text-[11px] tracking-[0.14em] text-[#5a6475] uppercase">
            <span>Systems · Web3 · Full-Stack</span>
            <span className="hidden items-center gap-2 sm:inline-flex">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1a2ffb]" />
            </span>
          </div>

          {/* Center Stage: Giant Editorial Headline + Dedicated 3D Stage (no overlap) */}
          <div className="relative my-4 grid flex-1 grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] md:gap-8">
            <div className="pointer-events-none relative z-10 min-w-0 space-y-4">
              <h1
                className="font-bold leading-[0.94] tracking-[-0.045em] text-[#0e1015]"
                style={{ fontSize: "clamp(3rem, 7.6vw, 6.75rem)" }}
              >
                Wafi
                <br />
                Annafis
              </h1>
            </div>

            <div
              aria-label="Interactive 3D Linux Tux character"
              data-cursor="drag"
              data-cursor-label="DRAG"
              className="relative z-20 h-[260px] w-full sm:h-[320px] md:h-full md:min-h-[340px]"
            >
              <HeroPhysics />
            </div>
          </div>

          {/* Bottom Hero Control Bar */}
          <div className="relative z-30 grid grid-cols-1 items-end gap-5 border-t border-border pt-5 md:grid-cols-[1.2fr_1fr]">
            <div className="space-y-1.5">
              <p className="max-w-[38ch] text-base leading-snug text-[#39404d] md:text-xl">
                Systems, Web3, and full-stack engineer building durable
                software.
              </p>
              <p className="font-mono text-xs text-[#5a6475]">
                {totalContributions.toLocaleString()} GitHub contributions in the
                last year · Click or drag sculpture
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 md:justify-end">
              <a
                href="#work"
                data-cursor="view"
                className="lusion-pill min-h-[44px] px-6 py-3"
              >
                <span>Selected work</span>
                <span aria-hidden="true">→</span>
              </a>
              <a
                href="#contact"
                data-cursor="plus"
                className="lusion-pill lusion-pill--light min-h-[44px] px-6 py-3"
              >
                Contact
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Lusion Scroll Exploration Bar */}
        <div className="flex items-center justify-between px-1 font-mono text-[11px] tracking-[0.16em] text-[#5a6475] uppercase">
          <span aria-hidden="true">+</span>
          <a
            href="#work"
            data-cursor="plus"
            className="inline-flex items-center gap-2 transition-colors hover:text-[#0e1015]"
          >
            <span>SCROLL TO EXPLORE</span>
            <span aria-hidden="true">↓</span>
          </a>
          <span aria-hidden="true">+</span>
        </div>
      </div>
    </section>
  );
}
