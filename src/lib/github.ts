import { graphql } from "@octokit/graphql";
import { unstable_cache } from "next/cache";

export interface RepoItem {
  name: string;
  description: string | null;
  url: string;
  stargazerCount: number;
  primaryLanguage: {
    name: string;
    color: string;
  } | null;
}

interface GitHubQueryResponse {
  user: {
    createdAt: string;
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: number;
      };
    };
    pinnedItems: {
      nodes: RepoItem[];
    };
    repositories: {
      nodes: RepoItem[];
    };
  };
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
        isPinned: false,
        startYear: new Date().getFullYear(),
      };
    }

    const query = `
      query ($username: String!) {
        user(login: $username) {
          createdAt
          contributionsCollection {
            contributionCalendar {
              totalContributions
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
            first: 6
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

    const data = await graphqlWithAuth<GitHubQueryResponse>(query, {
      username,
    });

    const pinned = data.user.pinnedItems.nodes;
    const hasPinned = pinned.length > 0;

    return {
      totalContributions:
        data.user.contributionsCollection.contributionCalendar.totalContributions,
      repos: hasPinned ? pinned : data.user.repositories.nodes,
      isPinned: hasPinned,
      startYear: new Date(data.user.createdAt).getFullYear(),
    };
  },
  ["github-portfolio-data"],
  { revalidate: 21600 }
);