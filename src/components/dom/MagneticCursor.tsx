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

    const updateTargetState = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        setVariant("default");
        setLabel("");
        return;
      }

      const cursorEl = target.closest<HTMLElement>("[data-cursor]");
      if (!cursorEl) {
        setVariant("default");
        setLabel("");
        return;
      }

      const nextType = cursorEl.dataset.cursor;
      if (isCursorVariant(nextType)) {
        const customLabel = cursorEl.dataset.cursorLabel;
        setVariant(nextType);
        setLabel(customLabel ?? DEFAULT_LABELS[nextType]);
      } else {
        setVariant("default");
        setLabel("");
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      setVisible(true);
      updateTargetState(e.target);
    };

    const handlePointerOver = (e: PointerEvent) => {
      updateTargetState(e.target);
    };

    const handlePointerLeave = () => {
      setVisible(false);
      setVariant("default");
      setLabel("");
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerover", handlePointerOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", handlePointerLeave);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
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
