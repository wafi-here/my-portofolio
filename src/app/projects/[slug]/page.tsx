import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HeaderNav } from "@/components/dom/HeaderNav";
import { CaseStudyVideoPlayer } from "@/components/dom/CaseStudyVideoPlayer";
import { getProjectSlugs, type ProjectMeta } from "@/lib/mdx";

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

async function loadProjectMdx(slug: string): Promise<{
  default: React.ComponentType;
  metadata: Omit<ProjectMeta, "slug">;
} | null> {
  try {
    const mod = await import(`@/content/projects/${slug}.mdx`);
    return {
      default: mod.default as React.ComponentType,
      metadata: mod.metadata as Omit<ProjectMeta, "slug">,
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const projectModule = await loadProjectMdx(slug);

  if (!projectModule) {
    return {
      title: "Case Study — Wafi Annafis",
    };
  }

  return {
    title: `${projectModule.metadata.title} — Wafi Annafis`,
    description: projectModule.metadata.summary,
  };
}

async function ProjectContentView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const projectModule = await loadProjectMdx(slug);

  if (!projectModule) {
    notFound();
  }

  const { default: ProjectContent, metadata } = projectModule;
  const hasMultipleClips =
    Array.isArray(metadata.reelClips) && metadata.reelClips.length > 1;

  return (
    <div className="space-y-12">
      {/* Lusion Editorial Split Header */}
      <header className="space-y-6 border-b border-border pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs tracking-widest text-[#5a6475] uppercase">
          <span>{metadata.category ?? "Case Study"}</span>
          {metadata.date && <span>{metadata.date}</span>}
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.35fr_0.65fr] md:items-start">
          <div className="space-y-4">
            <h1
              className="font-semibold leading-[1.04] tracking-[-0.03em] text-[#0e1015]"
              style={{ fontSize: "clamp(2rem, 4.4vw, 3.5rem)" }}
            >
              {metadata.title}
            </h1>
            <p className="max-w-[58ch] text-base leading-relaxed text-[#39404d] md:text-lg">
              {metadata.summary}
            </p>
          </div>

          <aside className="space-y-5 rounded-[16px] border border-border bg-[#f4f7fb] p-5 md:p-6">
            <div className="space-y-2.5">
              <p className="font-mono text-[11px] tracking-widest text-[#5a6475] uppercase">
                Stack
              </p>
              <div className="flex flex-wrap gap-1.5">
                {metadata.stack?.map((tech: string) => (
                  <span
                    key={tech}
                    className="rounded-full border border-border bg-[#e4eaf3] px-2.5 py-0.5 font-mono text-[11px] tracking-wider text-[#0e1015] uppercase"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {metadata.repoUrl ? (
              <div className="border-t border-border pt-4">
                <a
                  href={metadata.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-cursor="view"
                  data-cursor-label="REPO"
                  className="lusion-pill w-full justify-between"
                >
                  <span>Launch Repo</span>
                  <span aria-hidden="true">↗</span>
                </a>
              </div>
            ) : (
              <div className="border-t border-border pt-4">
                <span className="font-mono text-[11px] tracking-wider text-[#5a6475] uppercase">
                  Private / Anonymized Architecture
                </span>
              </div>
            )}
          </aside>
        </div>
      </header>

      {/* Full-Width Screencast Video Player */}
      {hasMultipleClips && metadata.reelClips ? (
        <CaseStudyVideoPlayer
          clips={metadata.reelClips}
          title={metadata.title}
        />
      ) : metadata.video ? (
        <div className="overflow-hidden rounded-[16px] border border-border bg-[#0c0e14] shadow-sm">
          <video
            src={metadata.video}
            controls
            playsInline
            preload="metadata"
            aria-label={`${metadata.title} demo screencast`}
            className="aspect-video w-full bg-[#0c0e14] object-contain"
          />
        </div>
      ) : null}

      {/* Styled MDX Body */}
      <article className="prose prose-neutral max-w-none rounded-[18px] border border-border bg-[#f4f7fb] p-6 md:p-12 prose-headings:tracking-tight prose-headings:text-[#0e1015] prose-p:leading-relaxed prose-p:text-[#39404d] prose-li:text-[#39404d] prose-strong:text-[#0e1015] prose-a:text-[#1a2ffb] prose-code:font-mono prose-pre:rounded-xl prose-pre:bg-[#0c0e14] prose-pre:text-[#f2f5fa] [&>h1:first-child]:hidden">
        <ProjectContent />
      </article>
    </div>
  );
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <div className="min-h-screen bg-[#e4eaf3] text-[#0e1015]">
      <HeaderNav />

      <main className="mx-auto max-w-[1120px] px-5 pt-24 pb-24 md:px-12">
        <div className="mb-10 flex items-center justify-between">
          <Link
            href="/#work"
            data-cursor="view"
            data-cursor-label="BACK"
            className="lusion-pill lusion-pill--light"
          >
            <span aria-hidden="true">←</span>
            <span>Back to work</span>
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="space-y-8">
              <div className="h-12 w-2/3 animate-pulse rounded-xl bg-[#dce4f0]" />
              <div className="h-6 w-1/2 animate-pulse rounded-lg bg-[#dce4f0]" />
              <div className="aspect-video w-full animate-pulse rounded-[16px] bg-[#0c0e14]/15" />
            </div>
          }
        >
          <ProjectContentView params={params} />
        </Suspense>
      </main>
    </div>
  );
}
