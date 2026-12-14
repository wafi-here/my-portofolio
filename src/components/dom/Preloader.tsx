"use client";

import { useEffect, useRef, useState } from "react";
import { useProgress } from "@react-three/drei";
import gsap from "gsap";

/**
 * Lusion-style 00 -> 100 preloader synced to Drei's asset loader,
 * with a fallback progression so procedural scenes still reveal smoothly.
 */
export function Preloader() {
  const { active, progress } = useProgress();
  const overlayRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const [displayCount, setDisplayCount] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Skip preloader if reduced motion is enabled
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDone(true);
      return;
    }

    const counter = { value: 0 };
    const target = active ? Math.max(progress, 15) : 100;

    const tween = gsap.to(counter, {
      value: target,
      duration: active ? 0.5 : 0.9,
      ease: "power2.out",
      onUpdate: () => {
        const rounded = Math.round(counter.value);
        setDisplayCount(rounded);
        if (barRef.current) {
          barRef.current.style.transform = `scaleX(${counter.value / 100})`;
        }
      },
      onComplete: () => {
        if (!active && overlayRef.current) {
          gsap.to(overlayRef.current, {
            yPercent: -100,
            duration: 0.85,
            delay: 0.15,
            ease: "expo.inOut",
            onComplete: () => setDone(true),
          });
        }
      },
    });

    return () => {
      tween.kill();
    };
  }, [active, progress]);

  if (done) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#0c0e14] p-8 text-[#f2f5fa] md:p-12"
    >
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-[#a1abc0]">
        <span>Wafi Annafis</span>
        <span>Initializing WebGL</span>
      </div>

      {/* Center morphing progress bar */}
      <div className="mx-auto w-full max-w-xs">
        <div className="h-3 w-full overflow-hidden bg-white/10">
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-[#f2f5fa]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>

      {/* Bottom-left Lusion-style giant numeric counter */}
      <div className="flex items-end justify-between">
        <span
          className="font-mono font-medium leading-none tracking-tighter tabular-nums"
          style={{ fontSize: "clamp(3.5rem, 10vw, 7rem)" }}
        >
          {String(displayCount).padStart(2, "0")}
        </span>
        <span className="font-mono text-xs uppercase tracking-widest text-[#a1abc0]">
          Systems / Web3 / Full-Stack
        </span>
      </div>
    </div>
  );
}