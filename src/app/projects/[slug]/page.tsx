import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { getProjectSlugs } from "@/lib/mdx";

export function generateStaticParams() {
  return getProjectSlugs().map((slug) => ({ slug }));
}

async function ProjectContentView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  try {
    const { default: ProjectContent, metadata } = await import(
      `@/content/projects/${slug}.mdx`
    );

    return (
      <>
        <div className="mt-6 flex flex-wrap gap-2">
          {metadata.stack?.map((tech: string) => (
            <Badge key={tech} variant="secondary">
              {tech}
            </Badge>
          ))}
        </div>

        <article className="prose prose-neutral dark:prose-invert mt-8 max-w-none">
          <ProjectContent />
        </article>
      </>
    );
  } catch {
    notFound();
  }
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <Link
        href="/"
        className="text-sm text-muted-foreground hover:text-foreground"
      >
        ← Back to portfolio
      </Link>

      <Suspense
        fallback={
          <div className="mt-8 space-y-4">
            <div className="h-6 w-48 animate-pulse rounded bg-muted" />
            <div className="h-40 w-full animate-pulse rounded-xl bg-muted" />
          </div>
        }
      >
        <ProjectContentView params={params} />
      </Suspense>
    </main>
  );
}