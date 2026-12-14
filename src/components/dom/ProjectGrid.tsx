"use client";

import React, { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { ProjectMeta } from "@/lib/mdx";
import { CaseStudyOverlay } from "./CaseStudyOverlay";
import { ProjectVideoCard } from "./ProjectVideoCard";

export interface ProjectGridProps {
  projects: ProjectMeta[];
}

export function ProjectGrid({ projects }: ProjectGridProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const [transitionState, setTransitionState] = useState<{
    project: ProjectMeta;
    originPathname: string;
  } | null>(null);

  const activeProject =
    transitionState && transitionState.originPathname === pathname
      ? transitionState.project
      : null;

  useEffect(() => {
    const handlePageShow = () => {
      setTransitionState(null);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  useEffect(() => {
    if (!activeProject) return;
    const safetyReset = window.setTimeout(() => {
      setTransitionState(null);
    }, 3000);
    return () => window.clearTimeout(safetyReset);
  }, [activeProject]);

  const handleNavigate = useCallback(
    (project: ProjectMeta, event?: React.MouseEvent<HTMLAnchorElement>) => {
      if (
        event &&
        (event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          event.button !== 0)
      ) {
        return;
      }
      event?.preventDefault();
      setTransitionState({ project, originPathname: pathname });
    },
    [pathname]
  );

  const handleCovered = useCallback(
    (project: ProjectMeta) => {
      router.push(`/projects/${project.slug}`);
    },
    [router]
  );

  return (
    <>
      <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
        {projects.map((project, index) => (
          <ProjectVideoCard
            key={project.slug}
            project={project}
            index={index}
            onNavigate={handleNavigate}
          />
        ))}
      </div>

      <CaseStudyOverlay project={activeProject} onCovered={handleCovered} />
    </>
  );
}
