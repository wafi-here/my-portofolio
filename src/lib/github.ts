import { graphql } from "@octokit/graphql";
import { unstable_cache } from "next/cache";

export interface RepoItem {
  name: string;
  description: string | null;
  url: string;
  stargazerCount: number;
  isPinned?: boolean;
  primaryLanguage: {
    name: string;
    color: string;
  } | null;
}

export interface ContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

type GitHubLevel =
  | "NONE"
  | "FIRST_QUARTILE"
  | "SECOND_QUARTILE"
  | "THIRD_QUARTILE"
  | "FOURTH_QUARTILE";

interface CalendarResponse {
  totalContributions: number;
  weeks: Array<{
    contributionDays: Array<{
      date: string;
      contributionCount: number;
      contributionLevel: GitHubLevel;
    }>;
  }>;
}

interface BaseGitHubResponse {
  user: {
    contributionsCollection: {
      contributionYears: number[];
      contributionCalendar: CalendarResponse;
    };
    pinnedItems: {
      nodes: RepoItem[];
    };
    repositories: {
      nodes: RepoItem[];
    };
  };
}

interface YearCalendarResponse {
  user: {
    contributionsCollection: {
      contributionCalendar: CalendarResponse;
    };
  };
}

const LEVEL_MAP: Record<GitHubLevel, 0 | 1 | 2 | 3 | 4> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

function flattenCalendar(calendar: CalendarResponse): ContributionDay[] {
  return calendar.weeks.flatMap((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVEL_MAP[day.contributionLevel] ?? 0,
    }))
  );
}

const graphqlWithAuth = graphql.defaults({
  headers: {
    authorization: `token ${process.env.GITHUB_TOKEN}`,
  },
});

export const getGitHubPortfolioData = unstable_cache(
  async () => {
    const username = process.env.GITHUB_USERNAME;
    if (!username || !process.env.GITHUB_TOKEN) {
      return {
        totalContributions: 0,
        repos: [] as RepoItem[],
        hasPinned: false,
        years: [] as number[],
        calendars: { last: [] as ContributionDay[] } as Record<
          string,
          ContributionDay[]
        >,
      };
    }

    const baseQuery = `
      query ($username: String!) {
        user(login: $username) {
          contributionsCollection {
            contributionYears
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                  contributionLevel
                }
              }
            }
          }
          pinnedItems(first: 6, types: REPOSITORY) {
            nodes {
              ... on Repository {
                name
                description
                url
                stargazerCount
                primaryLanguage {
                  name
                  color
                }
              }
            }
          }
          repositories(
            first: 10
            privacy: PUBLIC
            isFork: false
            orderBy: { field: PUSHED_AT, direction: DESC }
          ) {
            nodes {
              name
              description
              url
              stargazerCount
              primaryLanguage {
                name
                color
              }
            }
          }
        }
      }
    `;

    const baseData = await graphqlWithAuth<BaseGitHubResponse>(baseQuery, {
      username,
    });

    const years = baseData.user.contributionsCollection.contributionYears;
    const calendars: Record<string, ContributionDay[]> = {
      last: flattenCalendar(
        baseData.user.contributionsCollection.contributionCalendar
      ),
    };

    const yearQuery = `
      query ($username: String!, $from: DateTime!, $to: DateTime!) {
        user(login: $username) {
          contributionsCollection(from: $from, to: $to) {
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  date
                  contributionCount
                  contributionLevel
                }
              }
            }
          }
        }
      }
    `;

    await Promise.all(
      years.map(async (year) => {
        const res = await graphqlWithAuth<YearCalendarResponse>(yearQuery, {
          username,
          from: `${year}-01-01T00:00:00Z`,
          to: `${year}-12-31T23:59:59Z`,
        });
        calendars[String(year)] = flattenCalendar(
          res.user.contributionsCollection.contributionCalendar
        );
      })
    );

    const pinnedRepos: RepoItem[] = baseData.user.pinnedItems.nodes.map(
      (repo) => ({
        ...repo,
        isPinned: true,
      })
    );

    const pinnedNames = new Set(pinnedRepos.map((repo) => repo.name));
    const recentPublicRepos: RepoItem[] = baseData.user.repositories.nodes
      .filter((repo) => !pinnedNames.has(repo.name))
      .map((repo) => ({
        ...repo,
        isPinned: false,
      }));

    return {
      totalContributions:
        baseData.user.contributionsCollection.contributionCalendar
          .totalContributions,
      repos: [...pinnedRepos, ...recentPublicRepos].slice(0, 6),
      hasPinned: pinnedRepos.length > 0,
      years,
      calendars,
    };
  },
  ["github-portfolio-data-v3"],
  { revalidate: process.env.NODE_ENV === "development" ? 10 : 3600 }
);