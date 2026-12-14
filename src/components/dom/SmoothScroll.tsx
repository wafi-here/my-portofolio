"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function SmoothScroll({ children }: { children: ReactNode }) {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      autoRaf: true,
    });

    lenis.on("scroll", ScrollTrigger.update);

    let rafId: number | null = null;
    let lastBodyHeight = document.body.scrollHeight;

    const syncDimensions = () => {
      lenis.resize();
      ScrollTrigger.refresh();
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncDimensions();
      });
    };

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            const nextHeight = document.body.scrollHeight;
            if (nextHeight === lastBodyHeight) return;
            lastBodyHeight = nextHeight;
            scheduleSync();
          })
        : null;

    resizeObserver?.observe(document.body);
    scheduleSync();

    let cancelled = false;
    document.fonts?.ready
      ?.then(() => {
        if (!cancelled) {
          scheduleSync();
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
