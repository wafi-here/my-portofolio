import { Suspense } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { GitHubHeatmap } from "@/components/github-calendar";
import { HeroPhysics } from "@/components/canvas/HeroPhysics";
import { ScrollShowcase } from "@/components/canvas/ScrollShowcase";
import { SpatialTunnel } from "@/components/canvas/SpatialTunnel";
import { getGitHubPortfolioData } from "@/lib/github";
import { getAllProjects } from "@/lib/mdx";

const TECHNICAL_SCOPE = [
  {
    title: "Full-stack and distributed systems",
    details:
      "Next.js 15, React 19, TypeScript, NestJS 11, Express, Go, Temporal.io, PostgreSQL, Neon, Redis, Drizzle ORM, and Docker.",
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

function Crosshair({ position }: { position: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 grid h-3.5 w-3.5 place-items-center text-[#5a6475] ${position}`}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
        <path d="M6 1V11M1 6H11" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

export default async function HomePage() {
  const [{ repos, hasPinned, totalContributions, years, calendars }, projects] =
    await Promise.all([getGitHubPortfolioData(), getAllProjects()]);

  return (
    <div id="top" className="relative flex min-h-screen flex-col">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-50 flex h-16 items-center border-b border-border bg-[#e4eaf3]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between px-5 md:px-12">
          <Link
            href="#top"
            className="text-[1.0625rem] font-bold tracking-tight"
          >
            Wafi Annafis
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-8 text-sm font-medium text-[#39404d] md:flex"
          >
            <a href="#work" className="transition-colors hover:text-[#0e1015]">
              Work
            </a>
            <a
              href="#capabilities"
              className="transition-colors hover:text-[#0e1015]"
            >
              Capabilities
            </a>
            <a
              href="#activity"
              className="transition-colors hover:text-[#0e1015]"
            >
              Activity
            </a>
          </nav>

          <a
            href="#contact"
            className="inline-flex min-h-[38px] items-center rounded-full bg-[#0e1015] px-5 py-2 text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:bg-[#1a2ffb]"
          >
            Let&apos;s talk
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. Lusion-Style Interactive 3D Hero Frame */}
        <section
          aria-label="Introduction"
          className="flex min-h-[calc(100svh-4rem)] flex-col justify-center py-4 md:py-8"
        >
          <div className="mx-auto w-full max-w-[1280px] px-5 md:px-12">
            <div className="relative flex min-h-[clamp(480px,76svh,680px)] flex-col justify-between overflow-hidden rounded-[14px] border border-border bg-[#f4f7fb] p-6 md:p-12">
              <Crosshair position="top-3.5 left-3.5" />
              <Crosshair position="top-3.5 right-3.5" />
              <Crosshair position="bottom-3.5 left-3.5" />
              <Crosshair position="bottom-3.5 right-3.5" />

              {/* Center Stage: Giant Display Title + Interactive Rapier 3D Cluster */}
              <div className="relative grid flex-1 grid-cols-1 items-center">
                <h1
                  className="pointer-events-none relative z-10 max-w-[10ch] font-bold leading-[0.94] tracking-[-0.04em] text-[#0e1015]"
                  style={{ fontSize: "clamp(3.25rem, 10vw, 8.75rem)" }}
                >
                  Wafi Annafis
                </h1>

                <div
                  aria-label="Interactive 3D geometric sculpture"
                  className="absolute inset-0 z-20 cursor-grab active:cursor-grabbing md:left-[18%]"
                >
                  <HeroPhysics />
                </div>
              </div>

              {/* Bottom Hero Control Bar */}
              <div className="relative z-30 grid grid-cols-1 items-end gap-5 border-t border-border pt-5 md:grid-cols-[1.2fr_1fr]">
                <div className="space-y-1.5">
                  <p className="max-w-[36ch] text-lg leading-snug text-[#39404d] md:text-xl">
                    Systems, Web3, and full-stack engineer building durable
                    software.
                  </p>
                  <p className="font-mono text-xs text-[#5a6475]">
                    {totalContributions.toLocaleString()} GitHub contributions in
                    the last year · Click or hover sculpture
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 md:justify-end">
                  <a
                    href="#work"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0e1015] px-6 py-3 text-sm font-medium text-white transition-all hover:-translate-y-0.5 hover:bg-[#1a2ffb]"
                  >
                    Selected work
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#0e1015] px-6 py-3 text-sm font-medium text-[#0e1015] transition-all hover:-translate-y-0.5 hover:opacity-75"
                  >
                    Contact
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Noomo-Style Editorial Statement Band */}
        <section
          aria-label="Engineering philosophy"
          className="border-t border-border py-20 md:py-32"
        >
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-8 px-5 md:grid-cols-[1.15fr_1fr] md:gap-16 md:px-12">
            <h2
              className="font-semibold leading-[1.06] tracking-[-0.03em]"
              style={{ fontSize: "clamp(2rem, 4.2vw, 3.6rem)" }}
            >
              Engineering built to outlast trends.
            </h2>
            <p className="max-w-[48ch] text-base leading-relaxed text-[#39404d] md:text-lg">
              I build resilient software across zero-knowledge cryptography, EVM
              smart contracts, local-first desktop tools, and Linux
              infrastructure. Currently studying Sistem Informasi Jaringan dan
              Aplikasi at SMKN 1 Cimahi, focused on financial technology and
              practical systems.
            </p>
          </div>
        </section>

        {/* 3. Noomo-Style Scroll-Pinned 3D Showcase */}
        <ScrollShowcase />

        {/* 4. Lusion-Style 2-Column MDX Case Studies */}
        <section
          id="work"
          aria-labelledby="work-heading"
          className="border-t border-border py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1280px] px-5 md:px-12">
            <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
              <h2
                id="work-heading"
                className="font-semibold leading-[1.05] tracking-[-0.03em]"
                style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
              >
                Case studies
              </h2>
              <span className="font-mono text-xs uppercase tracking-widest text-[#5a6475]">
                {projects.length} featured systems
              </span>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
              {projects.map((project, idx) => (
                <Link
                  key={project.slug}
                  href={`/projects/${project.slug}`}
                  className="group flex flex-col gap-4"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[14px] border border-border bg-[#0c0e14] p-6 text-[#f2f5fa]">
                    <div className="flex h-full flex-col justify-between transition-transform duration-500 ease-out group-hover:scale-[1.02]">
                      <div className="flex items-center justify-between font-mono text-xs text-[#a1abc0]">
                        <span>{String(idx + 1).padStart(2, "0")}</span>
                        <span className="inline-flex h-2 w-2 rounded-full bg-[#1a2ffb]" />
                      </div>
                      <div>
                        <p className="font-mono text-xs uppercase tracking-widest text-[#8fa4ff]">
                          Case Study
                        </p>
                        <p className="mt-2 text-2xl font-semibold tracking-tight md:text-3xl">
                          {project.title}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-block -translate-x-2 text-[#1a2ffb] opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100"
                      >
                        →
                      </span>
                      <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                        {project.title}
                      </h3>
                    </div>
                    <p className="max-w-[52ch] text-sm leading-relaxed text-[#39404d] md:text-base">
                      {project.summary}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {project.stack.map((item) => (
                        <Badge
                          key={item}
                          variant="secondary"
                          className="rounded-full font-mono text-xs font-normal"
                        >
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Lusion Dark 3D Tunnel + Technical Scope Hairline Accordion */}
        <SpatialTunnel id="capabilities">
          <h2
            className="mb-12 font-semibold leading-[1.05] tracking-[-0.03em] text-[#f2f5fa]"
            style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
          >
            Technical scope
          </h2>

          <div className="border-t border-white/15">
            {TECHNICAL_SCOPE.map((item) => (
              <details
                key={item.title}
                open={item.defaultOpen}
                className="group border-b border-white/15"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-6 md:py-8">
                  <span className="text-xl font-medium tracking-tight text-[#f2f5fa] md:text-3xl">
                    {item.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex h-6 w-6 shrink-0 items-center justify-center text-[#a1abc0] transition-transform duration-300 group-open:rotate-45 group-open:text-[#1a2ffb]"
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <path
                        d="M12 5V19M5 12H19"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                </summary>
                <p className="max-w-[68ch] pb-7 text-base leading-relaxed text-[#a1abc0]">
                  {item.details}
                </p>
              </details>
            ))}
          </div>
        </SpatialTunnel>

        {/* 6. Live GitHub Contribution Activity & Public Repositories */}
        <section
          id="activity"
          aria-labelledby="activity-heading"
          className="border-t border-border py-20 md:py-28"
        >
          <div className="mx-auto max-w-[1280px] space-y-14 px-5 md:px-12">
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2
                  id="activity-heading"
                  className="font-semibold leading-[1.05] tracking-[-0.03em]"
                  style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
                >
                  Contribution activity
                </h2>
                <span className="font-mono text-xs text-[#5a6475]">
                  {totalContributions.toLocaleString()} contributions (last 12
                  months)
                </span>
              </div>

              <div className="rounded-[14px] border border-border bg-[#f4f7fb] p-5 md:p-7">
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
              <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                {hasPinned
                  ? "Featured & public repositories"
                  : "Public repositories"}
              </h3>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {repos.map((repo) => (
                  <a
                    key={repo.name}
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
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
                        {repo.description ?? "No description provided."}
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
            </div>
          </div>
        </section>

        {/* 7. Background & Contact */}
        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="border-t border-border py-20 md:py-28"
        >
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-12 px-5 md:grid-cols-2 md:px-12">
            <div className="space-y-4">
              <h2
                id="contact-heading"
                className="font-semibold leading-[1.05] tracking-[-0.03em]"
                style={{ fontSize: "clamp(2rem, 4vw, 3.25rem)" }}
              >
                Start a conversation
              </h2>
              <p className="max-w-[40ch] text-base text-[#39404d] md:text-lg">
                Open to engineering collaborations, systems work, and technical
                inquiries.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="mailto:wafiannafis767@gmail.com"
                  className="border-b border-[#0e1015] pb-0.5 text-base font-semibold transition-colors hover:border-[#1a2ffb] hover:text-[#1a2ffb]"
                >
                  wafiannafis767@gmail.com
                </a>
                <a
                  href="https://github.com/wafi-here"
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-sm text-[#5a6475] underline underline-offset-4 hover:text-[#0e1015]"
                >
                  GitHub (@wafi-here)
                </a>
              </div>
            </div>

            <div className="divide-y divide-border border-y border-border">
              <div className="grid grid-cols-[0.6fr_1.4fr] gap-4 py-5">
                <span className="text-sm text-[#5a6475]">Education</span>
                <div>
                  <p className="font-medium">
                    SMKN 1 Cimahi — Sistem Informasi Jaringan dan Aplikasi
                  </p>
                  <p className="font-mono text-xs text-[#5a6475]">
                    2025 to Present
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-[0.6fr_1.4fr] gap-4 py-5">
                <span className="text-sm text-[#5a6475]">Location</span>
                <p className="font-medium">Cimahi, West Java, Indonesia</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Architectural Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 text-sm text-[#39404d] md:px-12">
          <span>Wafi Annafis</span>
          <div className="flex items-center gap-6">
            <a
              href="https://github.com/wafi-here"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0e1015]"
            >
              GitHub
            </a>
            <a href="#top" className="hover:text-[#0e1015]">
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}