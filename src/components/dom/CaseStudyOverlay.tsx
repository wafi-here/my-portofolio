"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { ProjectMeta } from "@/lib/mdx";
import { useScenePreferences } from "@/components/canvas/SceneCanvas";

export interface CaseStudyOverlayProps {
  project: ProjectMeta | null;
  onCovered?: (project: ProjectMeta) => void;
}

export function CaseStudyOverlay({
  project,
  onCovered,
}: CaseStudyOverlayProps): React.JSX.Element {
  const curtainRef = useRef<HTMLDivElement>(null);
  const onCoveredRef = useRef(onCovered);
  const { reducedMotion } = useScenePreferences();

  useLayoutEffect(() => {
    const curtain = curtainRef.current;
    return () => {
      if (!curtain) return;
      gsap.killTweensOf(curtain);
      gsap.set(curtain, { yPercent: 100 });
    };
  }, []);

  useEffect(() => {
    onCoveredRef.current = onCovered;
  }, [onCovered]);

  useEffect(() => {
    const curtain = curtainRef.current;
    if (!curtain) return;

    if (!project) {
      gsap.killTweensOf(curtain);
      gsap.set(curtain, { yPercent: 100 });
      return;
    }

    if (reducedMotion) {
      gsap.set(curtain, { yPercent: 0 });
      const timer = window.setTimeout(() => {
        onCoveredRef.current?.(project);
      }, 20);
      return () => window.clearTimeout(timer);
    }

    const tween = gsap.fromTo(
      curtain,
      { yPercent: 100 },
      {
        yPercent: 0,
        duration: 0.48,
        ease: "power4.inOut",
        onComplete: () => {
          onCoveredRef.current?.(project);
        },
      }
    );

    return () => {
      tween.kill();
    };
  }, [project, reducedMotion]);

  const isOpen = Boolean(project);

  return (
    <div
      ref={curtainRef}
      aria-hidden={!isOpen}
      style={{ transform: "translateY(100%)" }}
      className={`fixed inset-0 z-[80] flex flex-col justify-between bg-[#0c0e14] px-6 py-8 text-[#f2f5fa] md:px-12 md:py-12 ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between font-mono text-xs tracking-widest text-[#a1abc0] uppercase">
        <span>Opening Case Study</span>
        <span className="inline-flex items-center gap-2 text-[#8fa4ff]">
          <span className="h-2 w-2 rounded-full bg-[#1a2ffb] motion-safe:animate-pulse" />
          LOADING
        </span>
      </div>

      <div className="mx-auto w-full max-w-[1280px] space-y-4">
        {project?.category && (
          <p className="font-mono text-xs tracking-widest text-[#8fa4ff] uppercase">
            {project.category}
          </p>
        )}
        <p
          className="max-w-[20ch] font-semibold leading-[1.04] tracking-[-0.03em] text-[#f2f5fa]"
          style={{ fontSize: "clamp(1.75rem, 4.5vw, 3.75rem)" }}
        >
          {project?.title ?? ""}
        </p>
      </div>

      <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between border-t border-white/15 pt-5 font-mono text-xs tracking-wider text-[#a1abc0] uppercase">
        <span>Wafi Annafis · Portfolio</span>
        <span>{project?.date ?? ""}</span>
      </div>
    </div>
  );
}
