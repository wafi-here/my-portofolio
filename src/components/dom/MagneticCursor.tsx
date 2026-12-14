"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import gsap from "gsap";

type CursorVariant = "default" | "play" | "view" | "drag" | "close" | "plus";

const DEFAULT_LABELS: Record<Exclude<CursorVariant, "default">, string> = {
  play: "PLAY",
  view: "VIEW",
  drag: "DRAG",
  close: "×",
  plus: "+",
};

function subscribeMediaQuery(query: string, callback: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function subscribeFinePointer(callback: () => void) {
  return subscribeMediaQuery("(pointer: fine)", callback);
}

function getFinePointerSnapshot() {
  return window.matchMedia("(pointer: fine)").matches;
}

function subscribeReducedMotion(callback: () => void) {
  return subscribeMediaQuery("(prefers-reduced-motion: reduce)", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getFalseServerSnapshot() {
  return false;
}

function isCursorVariant(value: string | undefined): value is Exclude<CursorVariant, "default"> {
  return (
    value === "play" ||
    value === "view" ||
    value === "drag" ||
    value === "close" ||
    value === "plus"
  );
}

export function MagneticCursor(): React.JSX.Element | null {
  const cursorRef = useRef<HTMLDivElement>(null);
  const finePointer = useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFalseServerSnapshot
  );
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getFalseServerSnapshot
  );

  const [visible, setVisible] = useState(false);
  const [variant, setVariant] = useState<CursorVariant>("default");
  const [label, setLabel] = useState("");

  const enabled = finePointer && !reducedMotion;

  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove("has-custom-cursor");
      return;
    }

    root.classList.add("has-custom-cursor");
    const el = cursorRef.current;
    if (!el) {
      return () => {
        root.classList.remove("has-custom-cursor");
      };
    }

    gsap.set(el, { xPercent: -50, yPercent: -50 });
    const xTo = gsap.quickTo(el, "x", { duration: 0.22, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.22, ease: "power3.out" });

    let isVisible = false;
    let currentVariant: CursorVariant = "default";
    let currentLabel = "";
    let hasPointer = false;
    let lastClientX = 0;
    let lastClientY = 0;
    let hoveredCursorEl: HTMLElement | null = null;
    let rafId: number | null = null;

    const applyTargetState = (nextVariant: CursorVariant, nextLabel: string) => {
      if (nextVariant !== currentVariant) {
        currentVariant = nextVariant;
        setVariant(nextVariant);
      }
      if (nextLabel !== currentLabel) {
        currentLabel = nextLabel;
        setLabel(nextLabel);
      }
    };

    const updateTargetState = (target: EventTarget | null) => {
      if (!(target instanceof Element) || !target.isConnected) {
        hoveredCursorEl = null;
        applyTargetState("default", "");
        return;
      }

      const cursorEl = target.closest<HTMLElement>("[data-cursor]");
      if (!cursorEl || !cursorEl.isConnected) {
        hoveredCursorEl = null;
        applyTargetState("default", "");
        return;
      }

      hoveredCursorEl = cursorEl;
      const nextType = cursorEl.dataset.cursor;
      if (isCursorVariant(nextType)) {
        const customLabel = cursorEl.dataset.cursorLabel;
        applyTargetState(nextType, customLabel ?? DEFAULT_LABELS[nextType]);
      } else {
        applyTargetState("default", "");
      }
    };

    const syncFromPoint = () => {
      if (!hasPointer || !isVisible) return;
      const targetAtPoint = document.elementFromPoint(lastClientX, lastClientY);
      updateTargetState(targetAtPoint);
    };

    const scheduleSyncFromPoint = () => {
      if (!hasPointer || !isVisible || rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncFromPoint();
      });
    };

    const handlePointerMove = (e: PointerEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      hasPointer = true;
      xTo(e.clientX);
      yTo(e.clientY);
      if (!isVisible) {
        isVisible = true;
        setVisible(true);
      }
      updateTargetState(e.target);
    };

    const handlePointerOver = (e: PointerEvent) => {
      updateTargetState(e.target);
    };

    const handlePointerDown = (e: PointerEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      hasPointer = true;
      updateTargetState(e.target);
      scheduleSyncFromPoint();
    };

    const handleScroll = () => {
      scheduleSyncFromPoint();
    };

    const handlePointerLeave = () => {
      isVisible = false;
      hasPointer = false;
      hoveredCursorEl = null;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      setVisible(false);
      applyTargetState("default", "");
    };

    const mutationObserver =
      typeof MutationObserver !== "undefined" && document.body
        ? new MutationObserver((mutations) => {
            if (!isVisible || !hasPointer) return;
            if (mutations.every((m) => el.contains(m.target))) return;
            if (hoveredCursorEl && !hoveredCursorEl.isConnected) {
              hoveredCursorEl = null;
              applyTargetState("default", "");
            }
            scheduleSyncFromPoint();
          })
        : null;

    mutationObserver?.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-cursor", "data-cursor-label"],
    });

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("scroll", handleScroll, {
      passive: true,
      capture: true,
    });
    document.addEventListener("pointerover", handlePointerOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      mutationObserver?.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", handleScroll, true);
      document.removeEventListener("pointerover", handlePointerOver);
      document.documentElement.removeEventListener("mouseleave", handlePointerLeave);
      root.classList.remove("has-custom-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  const isExpanded = variant !== "default";

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className={`magnetic-cursor-dot flex items-center justify-center rounded-full select-none ${
        visible ? "opacity-100" : "opacity-0"
      } ${
        isExpanded
          ? "h-[72px] w-[72px] border border-[#0e1015]/15 bg-[#f4f7fb]/85 text-[#0e1015] shadow-sm backdrop-blur-md"
          : "h-2.5 w-2.5 bg-[#1a2ffb]"
      }`}
    >
      {isExpanded && (
        <span
          className={`font-mono font-medium tracking-widest uppercase ${
            variant === "plus" || variant === "close" ? "text-lg leading-none" : "text-[11px]"
          }`}
        >
          {label}
        </span>
      )}
    </div>
  );
}
