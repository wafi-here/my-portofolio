"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ProjectMeta } from "@/lib/mdx";
import { KineticRibbon } from "@/components/canvas/KineticRibbon";
import { useScenePreferences } from "@/components/canvas/SceneCanvas";
import { buildReelItems, ReelModal } from "./ReelModal";

export interface PlayReelSectionProps {
  projects: ProjectMeta[];
}

export function PlayReelSection({
  projects,
}: PlayReelSectionProps): React.JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLButtonElement>(null);
  const ambientVideoRef = useRef<HTMLVideoElement>(null);
  const { reducedMotion } = useScenePreferences();

  const [reelOpen, setReelOpen] = useState(false);
  const [ambientLoaded, setAmbientLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);

  const reelItems = useMemo(() => buildReelItems(projects), [projects]);

  useEffect(() => {
    const target = previewRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting) {
          setAmbientLoaded(true);
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = ambientVideoRef.current;
    if (!video || !ambientLoaded) return;

    if (isInView && !reducedMotion) {
      video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }, [ambientLoaded, isInView, reducedMotion]);

  const handleApproachClick = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      const target = document.getElementById("capabilities");
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [reducedMotion]
  );

  const closeReel = useCallback(() => {
    setReelOpen(false);
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-label="Engineering philosophy and showcase reel"
      className="relative border-t border-border bg-[#e4eaf3] py-20 text-[#0e1015] md:py-28"
    >
      <div className="mx-auto w-full max-w-[1280px] space-y-16 px-5 md:space-y-24 md:px-12">
        {/* Top Half: Editorial Statement + Kinetic 3D Ribbon + Bio + OUR APPROACH */}
        <div className="relative overflow-hidden rounded-[20px] border border-border bg-[#f4f7fb] px-6 py-12 md:px-12 md:py-16">
          {/* 3D Kinetic Ribbon Stage behind/beside copy */}
          <div className="pointer-events-none relative mb-8 h-[210px] w-full md:absolute md:inset-y-0 md:right-0 md:mb-0 md:h-full md:w-[62%] md:opacity-95">
            <KineticRibbon
              className="h-full w-full"
              scrollTargetRef={sectionRef}
            />
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-8 md:grid-cols-[1.15fr_0.85fr] md:items-end">
            <div className="space-y-5">
              <p className="font-mono text-xs tracking-widest text-[#5a6475] uppercase">
                02 / Engineering Philosophy
              </p>
              <h2
                className="max-w-[14ch] font-semibold leading-[1.02] tracking-[-0.035em] text-[#0e1015]"
                style={{ fontSize: "clamp(2.2rem, 5.2vw, 4.5rem)" }}
              >
                Engineering Built to Outlast Trends
              </h2>
            </div>

            <div className="space-y-6 rounded-[14px] border border-border/70 bg-[#f4f7fb]/80 p-5 backdrop-blur-sm md:justify-self-end md:max-w-[44ch]">
              <p className="font-mono text-xs tracking-wider text-[#1a2ffb] uppercase">
                SMKN 1 Cimahi · Systems, Web3, Edge AI &amp; Linux infrastructure
              </p>
              <p className="text-sm leading-relaxed text-[#39404d] md:text-base">
                I build resilient software across zero-knowledge cryptography,
                EVM smart contracts, local-first desktop tools, and production
                Linux infrastructure—engineered for longevity rather than hype.
              </p>
              <div>
                <a
                  href="#capabilities"
                  onClick={handleApproachClick}
                  data-cursor="view"
                  className="lusion-pill"
                >
                  <span
                    aria-hidden="true"
                    className="inline-block h-1.5 w-1.5 rounded-full bg-[#1a2ffb]"
                  />
                  <span>OUR APPROACH</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Half: Full-Bleed Dark Rounded PLAY REEL Trigger */}
        <button
          ref={previewRef}
          type="button"
          onClick={() => setReelOpen(true)}
          disabled={reelItems.length === 0}
          aria-label={`Play interactive showcase reel (${reelItems.length} screencasts)`}
          data-cursor="play"
          data-cursor-label="PLAY"
          className="group relative flex min-h-[clamp(280px,46vw,520px)] w-full flex-col justify-between overflow-hidden rounded-[22px] border border-white/10 bg-[#0c0e14] p-6 text-left text-[#f2f5fa] shadow-xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a2ffb] md:p-12"
        >
          {/* Ambient <1 MB background clip, loaded & played only while visible */}
          <video
            ref={ambientVideoRef}
            src={ambientLoaded ? "/digital-inheritance.mp4" : undefined}
            preload="none"
            muted
            loop
            playsInline
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 transition-opacity duration-700 group-hover:opacity-50"
          />

          {/* Contrast scrim */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0c0e14] via-[#0c0e14]/55 to-[#0c0e14]/75"
          />

          {/* Top metadata row */}
          <div className="relative z-10 flex w-full items-center justify-between font-mono text-xs tracking-widest text-[#a1abc0] uppercase">
            <span>
              Interactive Reel · {String(reelItems.length).padStart(2, "0")}{" "}
              Screencasts
            </span>
            <span className="inline-flex items-center gap-2 text-[#8fa4ff]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#1a2ffb]" />
              Click to launch player
            </span>
          </div>

          {/* Center Giant PLAY ▶ REEL display cue */}
          <div className="relative z-10 my-auto flex flex-wrap items-center justify-center gap-4 py-8 text-center md:gap-8">
            <span
              className="font-bold tracking-[-0.04em] text-[#f2f5fa] uppercase transition-transform duration-500 group-hover:-translate-x-1"
              style={{ fontSize: "clamp(2.5rem, 8vw, 6.75rem)" }}
            >
              PLAY
            </span>
            <span
              aria-hidden="true"
              className="grid h-14 w-14 place-items-center rounded-full border border-white/25 bg-[#1a2ffb] text-white shadow-lg transition-transform duration-500 group-hover:scale-110 md:h-20 md:w-20"
            >
              <svg
                width="22"
                height="24"
                viewBox="0 0 22 24"
                fill="currentColor"
                className="ml-1"
              >
                <path d="M2 1.5L20.5 12L2 22.5V1.5Z" />
              </svg>
            </span>
            <span
              className="font-bold tracking-[-0.04em] text-[#f2f5fa] uppercase transition-transform duration-500 group-hover:translate-x-1"
              style={{ fontSize: "clamp(2.5rem, 8vw, 6.75rem)" }}
            >
              REEL
            </span>
          </div>

          {/* Bottom strip hint */}
          <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4 font-mono text-xs tracking-wider text-[#a1abc0] uppercase">
            <span>Systems · Web3 · Desktop · Utilities</span>
            <span className="text-[#f2f5fa] transition-colors group-hover:text-[#8fa4ff]">
              Open Interactive Showcase →
            </span>
          </div>
        </button>
      </div>

      <ReelModal
        open={reelOpen}
        onClose={closeReel}
        items={reelItems}
        initialIndex={0}
      />
    </section>
  );
}
