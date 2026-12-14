"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

/**
 * Non-blocking Lusion-style 00 -> 100 preloader.
 * Progresses deterministically on its own GSAP timeline so synchronous
 * shader/WASM compilation never freezes the counter at 00.
 */
export function Preloader() {
  const overlayRef = useRef<HTMLDivElement>(null);
  const barTrackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);

  const countRef = useRef<HTMLSpanElement>(null);

  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );

  const [done, setDone] = useState(false);

  useEffect(() => {
    if (reducedMotion) return;

    const overlay = overlayRef.current;
    const barTrack = barTrackRef.current;
    const bar = barRef.current;
    const mark = markRef.current;
    const countEl = countRef.current;
    if (!overlay || !barTrack || !bar || !mark || !countEl) return;

    const ctx = gsap.context(() => {
      const counter = { value: 0 };
      const tl = gsap.timeline();

      tl.to(counter, {
        value: 100,
        duration: 0.95,
        ease: "power2.out",
        onUpdate: () => {
          countEl.textContent = String(Math.round(counter.value)).padStart(2, "0");
          bar.style.transform = `scaleX(${counter.value / 100})`;
        },
      });

      tl.to(barTrack, {
        scaleX: 0.14,
        opacity: 0,
        duration: 0.18,
        ease: "power2.in",
      });

      tl.fromTo(
        mark,
        { opacity: 0, scale: 0.72 },
        { opacity: 1, scale: 1, duration: 0.24, ease: "back.out(1.8)" },
        "<+0.05"
      );

      tl.to(overlay, {
        yPercent: -100,
        duration: 0.75,
        delay: 0.1,
        ease: "expo.inOut",
        onComplete: () => setDone(true),
      });
    }, overlay);

    return () => ctx.revert();
  }, [reducedMotion]);

  if (done || reducedMotion) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#0c0e14] p-8 text-[#f2f5fa] md:p-12"
    >
      <div className="flex items-center justify-between font-mono text-xs uppercase tracking-widest text-[#a1abc0]">
        <span>Wafi Annafis</span>
        <span>Initializing Studio</span>
      </div>

      {/* Center progress bar that morphs into the geometric W mark at 100 */}
      <div className="relative mx-auto flex h-12 w-full max-w-xs items-center justify-center">
        <div
          ref={barTrackRef}
          className="h-2 w-full origin-center overflow-hidden bg-white/10"
        >
          <div
            ref={barRef}
            className="h-full w-full origin-left bg-[#f2f5fa]"
            style={{ transform: "scaleX(0)" }}
          />
        </div>

        <div
          ref={markRef}
          className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0"
        >
          <svg
            width="56"
            height="34"
            viewBox="0 0 56 34"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M4 5L14.5 29L24 11L32 29L42.5 5"
              stroke="#f2f5fa"
              strokeWidth="4.2"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <rect x="47" y="23" width="6" height="6" fill="#1a2ffb" />
          </svg>
        </div>
      </div>

      {/* Bottom-left Lusion-style giant numeric counter */}
      <div className="flex items-end justify-between">
        <span
          ref={countRef}
          className="font-mono font-medium leading-none tracking-tighter tabular-nums"
          style={{ fontSize: "clamp(3.5rem, 10vw, 7rem)" }}
        >
          00
        </span>
        <span className="font-mono text-xs uppercase tracking-widest text-[#a1abc0]">
          Systems / Web3 / Full-Stack
        </span>
      </div>
    </div>
  );
}
