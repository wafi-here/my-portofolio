import fs from "node:fs";
import path from "node:path";
import { graphql } from "@octokit/graphql";

// 1. Load .env.local automatically
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

if (!process.env.GITHUB_TOKEN) {
  console.error("Missing GITHUB_TOKEN in .env.local");
  process.exit(1);
}

const graphqlWithAuth = graphql.defaults({
  headers: {
    authorization: `token ${process.env.GITHUB_TOKEN}`,
  },
});

const QUERY = `
  query ($cursor: String) {
    viewer {
      login
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        orderBy: { field: CREATED_AT, direction: ASC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          description
          url
          isPrivate
          isFork
          createdAt
          pushedAt
          primaryLanguage {
            name
          }
          repositoryTopics(first: 10) {
            nodes {
              topic {
                name
              }
            }
          }
          readmeUpper: object(expression: "HEAD:README.md") {
            ... on Blob { text }
          }
          readmeLower: object(expression: "HEAD:readme.md") {
            ... on Blob { text }
          }
          readmeNoExt: object(expression: "HEAD:README") {
            ... on Blob { text }
          }
        }
      }
    }
  }
`;

// Strip noisy shield badges & HTML image tags so AI summarization stays focused
function cleanReadme(raw) {
  if (!raw) return "_No README found in this repository._";
  return raw
    .replace(/\[!\[.*?\]\(.*?\)\]\(.*?\)/g, "")
    .replace(/!\[.*?\]\(https?:\/\/img\.shields\.io.*?\)/g, "")
    .replace(/<img[^>]*>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function main() {
  let hasNextPage = true;
  let cursor = null;
  let viewerLogin = "";
  const allRepos = [];

  while (hasNextPage) {
    const res = await graphqlWithAuth(QUERY, { cursor });
    viewerLogin = res.viewer.login;
    allRepos.push(...res.viewer.repositories.nodes);
    hasNextPage = res.viewer.repositories.pageInfo.hasNextPage;
    cursor = res.viewer.repositories.pageInfo.endCursor;
  }

  // Filter out forks if you only want projects you initiated (remove .filter to keep forks)
  const ownedRepos = allRepos.filter((repo) => !repo.isFork);

  const sections = [
    `# Developer Journey Archive (@${viewerLogin})`,
    `Generated on ${new Date().toISOString().split("T")[0]} • ${ownedRepos.length} repositories sorted chronologically.\n`,
  ];

  let currentYear = "";

  for (const repo of ownedRepos) {
    const createdDate = repo.createdAt.split("T")[0];
    const year = createdDate.slice(0, 4);

    if (year !== currentYear) {
      currentYear = year;
      sections.push(`\n---\n\n# Year ${year}\n`);
    }

    const visibility = repo.isPrivate ? "Private" : "Public";
    const lang = repo.primaryLanguage?.name ?? "N/A";
    const topics = repo.repositoryTopics.nodes.map((t) => t.topic.name);
    const readmeText =
      repo.readmeUpper?.text ??
      repo.readmeLower?.text ??
      repo.readmeNoExt?.text ??
      "";

    sections.push(`## ${repo.name} (${createdDate})`);
    sections.push(
      `- **Visibility:** ${visibility} | **Primary Language:** ${lang} | **Last Updated:** ${repo.pushedAt.split("T")[0]}`
    );
    if (topics.length > 0) {
      sections.push(`- **Topics:** ${topics.join(", ")}`);
    }
    if (repo.description) {
      sections.push(`- **Description:** ${repo.description}`);
    }
    sections.push(`\n### README Content\n\n${cleanReadme(readmeText)}\n`);
  }

  const outputPath = path.join(process.cwd(), "developer-journey.md");
  fs.writeFileSync(outputPath, sections.join("\n"), "utf8");

  const privateCount = ownedRepos.filter((r) => r.isPrivate).length;
  const publicCount = ownedRepos.length - privateCount;
  console.log(
    `Saved ${ownedRepos.length} repos (${publicCount} public, ${privateCount} private) to developer-journey.md`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});