import { Suspense } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { HeaderNav } from "@/components/dom/HeaderNav";
import { HeroFrame } from "@/components/dom/HeroFrame";
import { PlayReelSection } from "@/components/dom/PlayReelSection";
import { ProjectGrid } from "@/components/dom/ProjectGrid";
import { ScopeAccordion, type ScopeItem } from "@/components/dom/ScopeAccordion";
import { GitHubHeatmap } from "@/components/github-calendar";
import { SpatialTunnel } from "@/components/canvas/SpatialTunnel";
import { getGitHubPortfolioData } from "@/lib/github";
import { getAllProjects } from "@/lib/mdx";

const TECHNICAL_SCOPE: ScopeItem[] = [
  {
    title: "Full-stack and distributed systems",
    details:
      "Next.js 16, React 19, TypeScript, NestJS 11, Express, Go, Temporal.io, PostgreSQL, Neon, Redis, Drizzle ORM, and Docker.",
    defaultOpen: true,
  },
  {
    title: "Smart contracts and Web3",
    details:
      "Solidity, Foundry, Hardhat, OpenZeppelin UUPS, ERC-4337 Account Abstraction, Verifying Paymasters, Base L2, and WebSocket indexers.",
    defaultOpen: false,
  },
  {
    title: "Desktop, mobile, and edge AI",
    details:
      "Tauri v2, Rust, SQLite local-first architectures, Kotlin 2.0, Jetpack Compose, CameraX, and on-device TensorFlow Lite.",
    defaultOpen: false,
  },
  {
    title: "Linux networking and infrastructure",
    details:
      "Ubuntu Server automation, Netplan, BIND9 DNS, DHCP and Chrony NTP, MariaDB, Samba, Bash scripting, OpenTofu, Pulumi, and CI/CD pipelines.",
    defaultOpen: false,
  },
];

export default async function HomePage() {
  const [{ repos, hasPinned, totalContributions, years, calendars }, projects] =
    await Promise.all([getGitHubPortfolioData(), getAllProjects()]);

  const featuredProject = projects[0];
  const featuredProjectSlug =
    featuredProject?.slug ?? "zero-knowledge-inheritance-vault";
  const featuredProjectTitle =
    featuredProject?.title ?? "Zero-Knowledge Digital Inheritance Vault";

  return (
    <div
      id="top"
      className="relative flex min-h-screen flex-col bg-[#e4eaf3] text-[#0e1015]"
    >
      {/* Persistent Lusion Studio Header & Full-Screen Drawer */}
      <HeaderNav />

      <main className="flex-1">
        {/* Act 1: Framed 3D Physics Hero + Fluid Cursor Ripple */}
        <HeroFrame totalContributions={totalContributions} />

        {/* Act 2: Engineering Philosophy, Kinetic 3D Ribbon & Interactive PLAY REEL */}
        <PlayReelSection projects={projects} />

        {/* Act 3: 10-Project 2-Column Visual Case Studies Grid */}
        <section
          id="work"
          aria-labelledby="work-heading"
          className="scroll-mt-16 border-t border-border bg-[#e4eaf3] py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1280px] px-5 md:px-12">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-3">
                <p className="font-mono text-xs tracking-widest text-[#5a6475] uppercase">
                  03 / Selected Systems
                </p>
                <h2
                  id="work-heading"
                  className="font-semibold leading-[1.05] tracking-[-0.03em]"
                  style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
                >
                  Case studies
                </h2>
              </div>
              <span className="font-mono text-xs uppercase tracking-widest text-[#5a6475]">
                {projects.length} featured systems
              </span>
            </div>

            <ProjectGrid projects={projects} />
          </div>
        </section>

        {/* Act 4 (Part A): Light-Surface Technical Scope Hairline Accordion */}
        <section
          id="capabilities"
          aria-labelledby="capabilities-heading"
          className="scroll-mt-16 border-t border-border bg-[#e4eaf3] py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1280px] space-y-10 px-5 md:px-12">
            <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-3">
                <p className="font-mono text-xs tracking-widest text-[#5a6475] uppercase">
                  04 / Capabilities &amp; Stack
                </p>
                <h2
                  id="capabilities-heading"
                  className="font-semibold leading-[1.05] tracking-[-0.03em]"
                  style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
                >
                  Technical scope
                </h2>
              </div>
              <p className="max-w-[46ch] text-sm leading-relaxed text-[#39404d] md:justify-self-end md:text-base">
                End-to-end engineering spanning distributed web platforms,
                verifiable smart contracts, local-first edge tooling, and Linux
                network automation.
              </p>
            </div>

            <div className="rounded-[18px] border border-border bg-[#f4f7fb] px-5 md:px-10">
              <ScopeAccordion items={TECHNICAL_SCOPE} />
            </div>
          </div>
        </section>

        {/* Act 4 (Part B): Live GitHub Contribution Activity & Pinned/Public Repos */}
        <section
          id="activity"
          aria-labelledby="activity-heading"
          className="scroll-mt-16 border-t border-border bg-[#e4eaf3] py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1280px] space-y-14 px-5 md:px-12">
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2">
                  <p className="font-mono text-xs tracking-widest text-[#5a6475] uppercase">
                    Open-Source Telemetry
                  </p>
                  <h2
                    id="activity-heading"
                    className="font-semibold leading-[1.05] tracking-[-0.03em]"
                    style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
                  >
                    Contribution activity
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#5a6475]">
                  {totalContributions.toLocaleString()} contributions (last 12
                  months)
                </span>
              </div>

              <div className="rounded-[18px] border border-border bg-[#f4f7fb] p-4 md:p-7">
                <Suspense
                  fallback={
                    <div className="h-[210px] w-full animate-pulse rounded-xl bg-[#dce4f0]" />
                  }
                >
                  <GitHubHeatmap years={years} calendars={calendars} />
                </Suspense>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                  {hasPinned
                    ? "Featured & public repositories"
                    : "Public repositories"}
                </h3>
                <a
                  href="https://github.com/wafi-here"
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="view"
                  data-cursor-label="GITHUB"
                  className="font-mono text-xs tracking-wider text-[#5a6475] uppercase underline underline-offset-4 transition-colors hover:text-[#1a2ffb]"
                >
                  View all on GitHub ↗
                </a>
              </div>

              {repos.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {repos.map((repo) => (
                    <a
                      key={repo.name}
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer"
                      data-cursor="view"
                      data-cursor-label="REPO"
                      className="group flex h-full flex-col justify-between rounded-[14px] border border-border bg-[#f4f7fb] p-5 transition-all hover:-translate-y-0.5 hover:border-[#0e1015]/40"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-semibold tracking-tight group-hover:text-[#1a2ffb]">
                            {repo.name}
                          </span>
                          <div className="flex shrink-0 items-center gap-2 font-mono text-xs text-[#5a6475]">
                            {repo.isPinned && (
                              <Badge variant="secondary" className="text-[11px]">
                                Pinned
                              </Badge>
                            )}
                            <span>★ {repo.stargazerCount}</span>
                          </div>
                        </div>
                        <p className="line-clamp-2 text-sm text-[#39404d]">
                          {repo.description?.trim() ||
                            "Open-source repository on GitHub"}
                        </p>
                      </div>

                      {repo.primaryLanguage && (
                        <div className="mt-4 flex items-center gap-2 font-mono text-xs text-[#5a6475]">
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: repo.primaryLanguage.color,
                            }}
                          />
                          <span>{repo.primaryLanguage.name}</span>
                        </div>
                      )}
                    </a>
                  ))}
                </div>
              ) : (
                <div className="rounded-[14px] border border-border bg-[#f4f7fb] p-6 text-sm text-[#39404d]">
                  Live repository telemetry is available on{" "}
                  <a
                    href="https://github.com/wafi-here"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#1a2ffb] underline underline-offset-4"
                  >
                    github.com/wafi-here
                  </a>
                  .
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Act 5: Isolated Multi-Stage 3D Tunnel -> Vibrant Shatter Finale (#contact) */}
        <SpatialTunnel />
      </main>

      {/* Act 6: Studio Footer + Dark Next-Page Exploration Bar */}
      <footer className="border-t border-border bg-[#e4eaf3] text-[#0e1015]">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-12 px-5 py-16 md:grid-cols-2 md:px-12 md:py-20">
          <div className="space-y-5">
            <p className="font-mono text-xs tracking-widest text-[#5a6475] uppercase">
              06 / Studio Info &amp; Contact
            </p>
            <div className="space-y-2">
              <p className="text-2xl font-semibold tracking-tight md:text-3xl">
                Wafi Annafis
              </p>
              <p className="max-w-[40ch] text-sm leading-relaxed text-[#39404d] md:text-base">
                Systems, Web3, and full-stack engineer building durable software
                with cryptographic precision and tactile web craft.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <a
                href="mailto:wafiannafis767@gmail.com"
                data-cursor="plus"
                className="border-b border-[#0e1015] pb-0.5 text-sm font-semibold transition-colors hover:border-[#1a2ffb] hover:text-[#1a2ffb] md:text-base"
              >
                wafiannafis767@gmail.com
              </a>
              <a
                href="https://github.com/wafi-here"
                target="_blank"
                rel="noreferrer"
                data-cursor="view"
                data-cursor-label="GITHUB"
                className="font-mono text-xs text-[#5a6475] uppercase underline underline-offset-4 transition-colors hover:text-[#0e1015]"
              >
                GitHub (@wafi-here)
              </a>
            </div>
          </div>

          <div className="divide-y divide-border border-y border-border">
            <div className="grid grid-cols-[0.55fr_1.45fr] gap-4 py-5">
              <span className="font-mono text-xs tracking-wider text-[#5a6475] uppercase">
                Education
              </span>
              <div>
                <p className="font-medium">
                  SMKN 1 Cimahi — Sistem Informasi Jaringan dan Aplikasi
                </p>
                <p className="mt-0.5 font-mono text-xs text-[#5a6475]">
                  2025 to Present
                </p>
              </div>
            </div>
            <div className="grid grid-cols-[0.55fr_1.45fr] gap-4 py-5">
              <span className="font-mono text-xs tracking-wider text-[#5a6475] uppercase">
                Location
              </span>
              <p className="font-medium">Cimahi, West Java, Indonesia</p>
            </div>
            <div className="grid grid-cols-[0.55fr_1.45fr] gap-4 py-5">
              <span className="font-mono text-xs tracking-wider text-[#5a6475] uppercase">
                Availability
              </span>
              <p className="font-medium">
                Systems engineering, Web3, and full-stack collaborations
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Dark Exploration Bar */}
        <div className="border-t border-white/10 bg-[#0c0e14] text-[#f2f5fa]">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-5 font-mono text-xs tracking-[0.14em] uppercase md:px-12">
            <div className="flex items-center gap-3 text-[#a1abc0]">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-[#1a2ffb]"
              />
              <span>KEEP SCROLLING TO EXPLORE</span>
            </div>

            <Link
              href={`/projects/${featuredProjectSlug}`}
              data-cursor="view"
              data-cursor-label="CASE"
              className="group inline-flex items-center gap-2 text-[#f2f5fa] transition-colors hover:text-[#8fa4ff]"
            >
              <span className="text-[#a1abc0]">Featured Case Study:</span>
              <span className="underline decoration-white/30 underline-offset-4 group-hover:decoration-[#8fa4ff]">
                {featuredProjectTitle}
              </span>
              <span aria-hidden="true">→</span>
            </Link>

            <div className="flex items-center gap-6 text-[#a1abc0]">
              <Link
                href="/#work"
                data-cursor="view"
                className="transition-colors hover:text-[#f2f5fa]"
              >
                Selected work
              </Link>
              <a
                href="#top"
                data-cursor="plus"
                className="transition-colors hover:text-[#f2f5fa]"
              >
                Back to top ↑
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
