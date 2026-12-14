"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ProjectMeta } from "@/lib/mdx";

export interface ReelItem {
  id: string;
  src: string;
  title: string;
  label: string;
  slug: string;
  category?: string;
  summary: string;
  stack: string[];
}

export interface ReelModalProps {
  open: boolean;
  onClose: () => void;
  items: ReelItem[];
  initialIndex?: number;
}

function formatClipLabel(shortTitle: string, src: string, multiClip: boolean): string {
  if (!multiClip) return shortTitle;
  if (src.includes("telegram-bot")) {
    return `${shortTitle} · Telegram Bot`;
  }
  if (src.includes("fdi-call")) {
    return `${shortTitle} · Web Dashboard`;
  }
  const stem = src.replace(/^\//, "").replace(/\.mp4$/i, "").replace(/-/g, " ");
  return `${shortTitle} · ${stem}`;
}

function formatClipTitle(fullTitle: string, src: string, multiClip: boolean): string {
  if (!multiClip) return fullTitle;
  if (src.includes("telegram-bot")) {
    return `${fullTitle} — Telegram Bot`;
  }
  if (src.includes("fdi-call")) {
    return `${fullTitle} — Web Dashboard`;
  }
  return fullTitle;
}

/**
 * Derives deduplicated playable reel entries from project `video` and `reelClips`
 * metadata, keeping multi-clip entries (e.g. fdi-call.mp4 & fdi-call-telegram-bot.mp4)
 * individually selectable with clear labels.
 */
export function buildReelItems(projects: ProjectMeta[]): ReelItem[] {
  const seen = new Set<string>();
  const items: ReelItem[] = [];

  for (const project of projects) {
    const rawSources = [
      ...(project.video ? [project.video] : []),
      ...(project.reelClips ?? []),
    ];

    const projectUniqueSources: string[] = [];
    for (const src of rawSources) {
      if (!src || seen.has(src)) continue;
      seen.add(src);
      projectUniqueSources.push(src);
    }

    const multiClip = projectUniqueSources.length > 1;
    const shortTitle = project.title.split(" — ")[0]?.trim() || project.title;

    for (const src of projectUniqueSources) {
      items.push({
        id: src,
        src,
        title: formatClipTitle(project.title, src, multiClip),
        label: formatClipLabel(shortTitle, src, multiClip),
        slug: project.slug,
        category: project.category,
        summary: project.summary,
        stack: project.stack,
      });
    }
  }

  return items;
}

function formatTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface ReelModalDialogProps {
  onClose: () => void;
  items: ReelItem[];
  initialIndex: number;
}

function ReelModalDialog({
  onClose,
  items,
  initialIndex,
}: ReelModalDialogProps): React.JSX.Element {
  const safeInitial = Math.min(Math.max(initialIndex, 0), items.length - 1);
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const activeItem = items[activeIndex] ?? items[0];

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key === "Tab") {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );

        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setPlaying(true);
    } else {
      video.pause();
      setPlaying(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (videoRef.current) {
        videoRef.current.muted = next;
      }
      return next;
    });
  }, []);

  const handleScrub = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(event.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
  }, []);

  const selectClip = useCallback((index: number) => {
    setActiveIndex(index);
    setCurrentTime(0);
    setDuration(0);
    setPlaying(true);
  }, []);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0c0e14]/95 p-4 text-[#f2f5fa] backdrop-blur-md md:p-8"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Showcase reel player: ${activeItem.title}`}
        className="flex max-h-[94vh] w-full max-w-[1200px] flex-col justify-between gap-4 overflow-y-auto rounded-[20px] border border-white/15 bg-[#0c0e14] p-4 shadow-2xl md:gap-5 md:p-7"
      >
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs tracking-widest text-[#a1abc0] uppercase">
              <span>
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(items.length).padStart(2, "0")}
              </span>
              {activeItem.category && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#8fa4ff]">{activeItem.category}</span>
                </>
              )}
            </div>
            <h3 className="truncate text-lg font-semibold tracking-tight text-[#f2f5fa] md:text-2xl">
              {activeItem.title}
            </h3>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close reel player"
            data-cursor="close"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-2 font-mono text-xs font-medium tracking-widest text-[#f2f5fa] uppercase transition-colors hover:border-[#1a2ffb] hover:bg-[#1a2ffb]"
          >
            <span>CLOSE</span>
            <span aria-hidden="true">×</span>
          </button>
        </div>

        {/* Active Video Stage */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[14px] border border-white/10 bg-black">
          <video
            ref={videoRef}
            key={activeItem.src}
            src={activeItem.src}
            playsInline
            autoPlay
            loop
            muted={muted}
            onClick={togglePlay}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onLoadedMetadata={(event) => {
              const media = event.currentTarget;
              setDuration(Number.isFinite(media.duration) ? media.duration : 0);
            }}
            onTimeUpdate={(event) => {
              setCurrentTime(event.currentTarget.currentTime);
            }}
            className="h-full w-full cursor-pointer object-contain"
          />
        </div>

        {/* Transport & Timeline Controls */}
        <div className="flex flex-col gap-3 rounded-[14px] border border-white/10 bg-white/[0.03] p-3 md:flex-row md:items-center md:justify-between md:gap-4 md:px-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause reel video" : "Play reel video"}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-mono text-xs font-medium tracking-widest text-[#f2f5fa] uppercase transition-colors hover:border-[#1a2ffb] hover:bg-[#1a2ffb]"
            >
              {playing ? "PAUSE" : "PLAY"}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Unmute reel video" : "Mute reel video"}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 py-1.5 font-mono text-xs font-medium tracking-widest text-[#f2f5fa] uppercase transition-colors hover:border-[#1a2ffb] hover:bg-[#1a2ffb]"
            >
              {muted ? "UNMUTE" : "MUTE"}
            </button>
          </div>

          <div className="flex flex-1 items-center gap-3">
            <span className="w-12 shrink-0 font-mono text-xs text-[#a1abc0]">
              {formatTimestamp(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              onChange={handleScrub}
              aria-label="Seek reel timeline"
              className="h-1.5 w-full cursor-pointer accent-[#1a2ffb]"
            />
            <span className="w-12 shrink-0 text-right font-mono text-xs text-[#a1abc0]">
              {formatTimestamp(duration)}
            </span>
          </div>

          <Link
            href={`/projects/${activeItem.slug}`}
            onClick={onClose}
            data-cursor="view"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#1a2ffb] px-5 py-1.5 font-mono text-xs font-medium tracking-widest text-white uppercase transition-opacity hover:opacity-90"
          >
            <span>Open Case Study →</span>
          </Link>
        </div>

        {/* 8-Clip Selector Strip */}
        <div
          aria-label="Screencast clip selector"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8"
        >
          {items.map((item, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectClip(index)}
                aria-pressed={isActive}
                className={`flex flex-col items-start justify-between gap-1 rounded-[10px] border px-3 py-2 text-left transition-colors ${
                  isActive
                    ? "border-[#1a2ffb] bg-[#1a2ffb]/20 text-white"
                    : "border-white/10 bg-white/[0.03] text-[#a1abc0] hover:border-white/30 hover:text-white"
                }`}
              >
                <span className="font-mono text-[10px] tracking-widest uppercase">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="line-clamp-2 text-xs font-medium leading-snug">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function ReelModal({
  open,
  onClose,
  items,
  initialIndex = 0,
}: ReelModalProps): React.JSX.Element | null {
  const isOpen = open && items.length > 0;
  const wasOpenRef = useRef(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        previousFocusRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <ReelModalDialog
      onClose={onClose}
      items={items}
      initialIndex={initialIndex}
    />
  );
}
