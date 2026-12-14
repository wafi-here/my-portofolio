"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { FallbackVisualKind, ProjectMeta } from "@/lib/mdx";
import { useScenePreferences } from "@/components/canvas/SceneCanvas";

export interface ProjectVideoCardProps {
  project: ProjectMeta;
  index: number;
  onNavigate?: (
    project: ProjectMeta,
    event?: React.MouseEvent<HTMLAnchorElement>
  ) => void;
}

function TerminalSchematic({ active }: { active: boolean }) {
  return (
    <div className="flex h-full w-full flex-col justify-between bg-[#0c0e14] px-5 pt-11 pb-4 font-mono text-[11px] leading-relaxed text-[#a1abc0] md:px-6 md:pt-11 md:pb-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-[#1a2ffb]" />
        </div>
        <span className="text-[10px] tracking-widest text-[#8fa4ff] uppercase">
          ubuntu-24.04 · bash
        </span>
      </div>

      <div className="space-y-1.5 py-2">
        <p className="text-[#f2f5fa]">
          <span className="text-[#1a2ffb]">$</span> ./provision.sh
          --role=netplan,bind9,chrony
        </p>
        <p className="text-emerald-400/90">
          [OK] Netplan YAML verified · rollback trap armed
        </p>
        <p className="text-[#a1abc0]">
          [OK] BIND9 authoritative zone + ISC-DHCP lease pool
        </p>
        <p className="text-[#a1abc0]">
          [OK] MariaDB + SFTP chroot jail + Samba ACL active
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] tracking-wider uppercase">
        <span>7 INFRA ROLES · CLI FLAGS</span>
        <span
          className={`inline-flex items-center gap-1.5 text-[#8fa4ff] ${
            active ? "opacity-100" : "opacity-75"
          }`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#1a2ffb] motion-safe:animate-pulse" />
          READY
        </span>
      </div>
    </div>
  );
}

function EdgeAiSchematic({ active }: { active: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0c0e14] px-5 pt-11 pb-4 font-mono text-[10px] text-[#a1abc0] md:px-6 md:pt-11 md:pb-6">
      {/* Subtle optical calibration grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(143,164,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(143,164,255,0.22) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      <div className="relative z-10 flex items-center justify-between tracking-widest uppercase">
        <span className="text-[#8fa4ff]">CAMERAX · YUV_420</span>
        <span>OFFLINE TFLITE</span>
      </div>

      {/* Central optical reticle */}
      <div className="relative z-10 my-auto flex items-center justify-center py-2">
        <div
          className={`relative flex h-24 w-36 items-center justify-center rounded-lg border border-[#1a2ffb]/50 bg-[#141928]/80 transition-transform duration-500 ${
            active ? "scale-105 border-[#1a2ffb]" : ""
          }`}
        >
          {/* Corner viewfinder brackets */}
          <span className="absolute top-1.5 left-1.5 h-2.5 w-2.5 border-t-2 border-l-2 border-[#8fa4ff]" />
          <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t-2 border-r-2 border-[#8fa4ff]" />
          <span className="absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b-2 border-l-2 border-[#8fa4ff]" />
          <span className="absolute right-1.5 bottom-1.5 h-2.5 w-2.5 border-r-2 border-b-2 border-[#8fa4ff]" />

          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#8fa4ff]/60">
            <span className="h-2 w-2 rounded-full bg-[#1a2ffb] motion-safe:animate-ping" />
          </div>
        </div>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-2.5 tracking-wider uppercase">
        <span>ANDROID API 24–35</span>
        <span className="text-[#8fa4ff]">ROOM SQLITE · 0KB NET</span>
      </div>
    </div>
  );
}

function ArchitectureSchematic({ active }: { active: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0c0e14] px-5 pt-11 pb-4 font-mono text-[10px] text-[#a1abc0] md:px-6 md:pt-11 md:pb-6">
      <div className="flex items-center justify-between tracking-widest uppercase">
        <span className="text-[#8fa4ff]">TOPOLOGY · RSC + WEBGL</span>
        <span>6H CACHE</span>
      </div>

      {/* Node-graph topology */}
      <div className="relative my-auto flex items-center justify-center py-1">
        <svg
          viewBox="0 0 320 110"
          className="h-24 w-full max-w-[300px]"
          aria-hidden="true"
        >
          <path
            d="M48 55 L138 28 L256 55 M48 55 L138 84 L256 55 M138 28 L138 84"
            fill="none"
            stroke={active ? "#1a2ffb" : "rgba(143,164,255,0.4)"}
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          <g>
            <rect
              x="10"
              y="38"
              width="76"
              height="34"
              rx="8"
              fill="#141824"
              stroke="rgba(242,245,250,0.2)"
            />
            <text
              x="48"
              y="59"
              textAnchor="middle"
              fill="#f2f5fa"
              fontSize="9"
            >
              MDX / RSC
            </text>
          </g>

          <g>
            <rect
              x="102"
              y="11"
              width="72"
              height="32"
              rx="8"
              fill="#141824"
              stroke="#1a2ffb"
            />
            <text
              x="138"
              y="31"
              textAnchor="middle"
              fill="#8fa4ff"
              fontSize="9"
            >
              NEXT 16
            </text>
          </g>

          <g>
            <rect
              x="102"
              y="68"
              width="72"
              height="32"
              rx="8"
              fill="#141824"
              stroke="rgba(242,245,250,0.2)"
            />
            <text
              x="138"
              y="88"
              textAnchor="middle"
              fill="#a1abc0"
              fontSize="9"
            >
              GRAPHQL
            </text>
          </g>

          <g>
            <rect
              x="222"
              y="38"
              width="86"
              height="34"
              rx="8"
              fill="#141824"
              stroke="rgba(242,245,250,0.2)"
            />
            <text
              x="265"
              y="59"
              textAnchor="middle"
              fill="#f2f5fa"
              fontSize="9"
            >
              R3F VIEWPORT
            </text>
          </g>
        </svg>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-2.5 tracking-wider uppercase">
        <span>STATIC SHELL · ZERO COST</span>
        <span className="text-[#8fa4ff]">TURBOPACK</span>
      </div>
    </div>
  );
}

function FallbackSchematic({
  kind,
  active,
}: {
  kind?: FallbackVisualKind;
  active: boolean;
}) {
  switch (kind) {
    case "terminal":
      return <TerminalSchematic active={active} />;
    case "edge-ai":
      return <EdgeAiSchematic active={active} />;
    case "architecture":
    default:
      return <ArchitectureSchematic active={active} />;
  }
}

export function ProjectVideoCard({
  project,
  index,
  onNavigate,
}: ProjectVideoCardProps): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const { reducedMotion } = useScenePreferences();

  const [shouldLoad, setShouldLoad] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isActive = isInView || isHovered;
  const formattedIndex = String(index + 1).padStart(2, "0");

  useEffect(() => {
    const target = frameRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        setIsInView(entry.isIntersecting);
        if (entry.isIntersecting && project.video) {
          setShouldLoad(true);
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [project.video]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !project.video || !shouldLoad) return;

    if (isActive && !reducedMotion) {
      video.play().catch(() => {});
    } else if (!video.paused) {
      video.pause();
    }
  }, [project.video, shouldLoad, isActive, reducedMotion]);

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (project.video) {
      setShouldLoad(true);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!onNavigate) return;
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    onNavigate(project, event);
  };

  const visibleStack = project.stack.slice(0, 4);
  const extraStackCount = Math.max(0, project.stack.length - 4);

  return (
    <Link
      href={`/projects/${project.slug}`}
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      data-cursor="view"
      data-cursor-label="VIEW"
      className="group flex flex-col gap-4 focus-visible:outline-none"
    >
      <div
        ref={frameRef}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-border bg-[#0c0e14] text-[#f2f5fa] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:border-[#1a2ffb]/50 group-focus-visible:ring-2 group-focus-visible:ring-[#1a2ffb]"
      >
        {project.video ? (
          <video
            ref={videoRef}
            src={shouldLoad ? project.video : undefined}
            preload={shouldLoad && reducedMotion ? "metadata" : "none"}
            muted
            loop
            playsInline
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        ) : (
          <FallbackSchematic kind={project.fallbackVisual} active={isActive} />
        )}

        {/* Minimal top overlay: index tag + subtle cobalt status dot only */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-[#0c0e14]/75 via-[#0c0e14]/25 to-transparent px-4 py-3.5">
          <span className="rounded-full border border-white/15 bg-[#0c0e14]/70 px-2.5 py-0.5 font-mono text-[11px] tracking-widest text-[#f2f5fa] backdrop-blur-sm">
            {formattedIndex}
          </span>
          <span
            aria-hidden="true"
            className={`inline-flex h-2 w-2 rounded-full bg-[#1a2ffb] transition-transform duration-300 ${
              isActive ? "scale-125" : "opacity-80"
            }`}
          />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {visibleStack.map((item) => (
            <span
              key={item}
              className="rounded-full border border-border bg-[#f4f7fb] px-2.5 py-0.5 font-mono text-[11px] tracking-wider text-[#39404d] uppercase"
            >
              {item}
            </span>
          ))}
          {extraStackCount > 0 && (
            <span className="rounded-full border border-border bg-[#dce4f0] px-2.5 py-0.5 font-mono text-[11px] tracking-wider text-[#0e1015] uppercase">
              +{extraStackCount}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block -translate-x-2 font-mono text-[#1a2ffb] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
          >
            →
          </span>
          <h3 className="text-xl font-semibold tracking-tight text-[#0e1015] transition-colors group-hover:text-[#1a2ffb] md:text-2xl">
            {project.title}
          </h3>
        </div>

        <p className="line-clamp-2 max-w-[56ch] text-sm leading-relaxed text-[#39404d] md:text-base">
          {project.summary}
        </p>
      </div>
    </Link>
  );
}
