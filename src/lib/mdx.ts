import fs from "node:fs";
import path from "node:path";

export interface ProjectMeta {
  slug: string;
  title: string;
  summary: string;
  date: string;
  stack: string[];
  repoUrl?: string;
}

const PROJECTS_DIR = path.join(process.cwd(), "src/content/projects");

export function getProjectSlugs(): string[] {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  return fs
    .readdirSync(PROJECTS_DIR)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => file.replace(/\.mdx$/, ""));
}

export async function getAllProjects(): Promise<ProjectMeta[]> {
  const slugs = getProjectSlugs();

  const projects = await Promise.all(
    slugs.map(async (slug) => {
      const mod = await import(`@/content/projects/${slug}.mdx`);
      return {
        slug,
        ...(mod.metadata as Omit<ProjectMeta, "slug">),
      };
    })
  );

  return projects.sort((a, b) => (a.date < b.date ? 1 : -1));
}