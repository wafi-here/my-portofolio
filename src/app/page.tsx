import { Suspense } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { GitHubHeatmap } from "@/components/github-calendar";
import { getGitHubPortfolioData } from "@/lib/github";
import { getAllProjects } from "@/lib/mdx";

export default async function HomePage() {
  const [{ pinnedRepos, totalContributions }, projects] = await Promise.all([
    getGitHubPortfolioData(),
    getAllProjects(),
  ]);

  const username = process.env.GITHUB_USERNAME ?? "";

  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-16">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">Developer Portfolio</h1>
        <p className="text-muted-foreground">
          {totalContributions.toLocaleString()} GitHub contributions in the last year.
        </p>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Contribution Activity</h2>
        <Suspense
          fallback={
            <div className="h-[182px] w-full animate-pulse rounded-xl border bg-card" />
          }
        >
          <GitHubHeatmap username={username} />
        </Suspense>
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Case Studies</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {projects.map((project) => (
            <Link key={project.slug} href={`/projects/${project.slug}`}>
              <Card className="h-full transition-colors hover:border-foreground/40">
                <CardHeader>
                  <CardTitle>{project.title}</CardTitle>
                  <CardDescription>{project.summary}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-1.5">
                  {project.stack.map((item) => (
                    <Badge key={item} variant="secondary">
                      {item}
                    </Badge>
                  ))}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Pinned Repositories</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {pinnedRepos.map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noreferrer"
            >
              <Card className="h-full transition-colors hover:border-foreground/40">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between text-base">
                    <span>{repo.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      ★ {repo.stargazerCount}
                    </span>
                  </CardTitle>
                  <CardDescription>
                    {repo.description ?? "No description provided."}
                  </CardDescription>
                </CardHeader>
                {repo.primaryLanguage && (
                  <CardContent>
                    <Badge variant="outline">{repo.primaryLanguage.name}</Badge>
                  </CardContent>
                )}
              </Card>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}