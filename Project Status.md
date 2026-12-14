## Project Status

```bash
wafiannafis@wafixyz:~/my_Project/wafi-porto/my-portfolio$ npm run dev

> my-portfolio@0.1.0 dev
> next dev

▲ Next.js 16.5.1 (Turbopack)
- Local:         http://localhost:3000
- Network:       http://172.16.201.203:3000
- Environments: .env.local
✓ Ready in 381ms
✓ Running next.config.ts took 74ms
Attention: Next.js now collects completely anonymous telemetry regarding usage.
This information is used to shape Next.js' roadmap and prioritize features.
You can learn more, including how to opt-out if you'd not like to participate in this anonymous program, by visiting the following URL:
https://nextjs.org/telemetry

- Cache Components enabled
- Partial Prefetching enabled

○ Compiling / ...
⨯ ./src/app/page.tsx:11:1
Error: Module not found: Can't resolve '@/components/github-calendar'
   9 | } from "@/components/ui/card";
  10 | import { Separator } from "@/components/ui/separator";
> 11 | import { GitHubHeatmap } from "@/components/github-calendar";
     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  12 | import { getGitHubPortfolioData } from "@/lib/github";
  13 | import { getAllProjects } from "@/lib/mdx";
  14 |

Import map: aliased to relative './src/components/github-calendar' inside of [project]/


https://nextjs.org/docs/messages/module-not-found


⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: next/font: warning:
Failed to download Geist from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: next/font: warning:
Failed to download Geist Mono from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


 GET / 500 in 766ms (next.js: 659ms, application-code: 107ms)
⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: next/font: warning:
Failed to download Geist from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: next/font: warning:
Failed to download Geist Mono from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


[browser] Uncaught Error: ./src/app/page.tsx:11:1
Error: Module not found: Can't resolve '@/components/github-calendar'
   9 | } from "@/components/ui/card";
  10 | import { Separator } from "@/components/ui/separator";
> 11 | import { GitHubHeatmap } from "@/components/github-calendar";
     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  12 | import { getGitHubPortfolioData } from "@/lib/github";
  13 | import { getAllProjects } from "@/lib/mdx";
  14 |

Import map: aliased to relative './src/components/github-calendar' inside of [project]/


https://nextjs.org/docs/messages/module-not-found


    at <unknown> (https://nextjs.org/docs/messages/module-not-found)
    at <unknown> (https://nextjs.org/docs/messages/module-not-found)
[browser] ./src/app/page.tsx:11:1
Error: Module not found: Can't resolve '@/components/github-calendar'
   9 | } from "@/components/ui/card";
  10 | import { Separator } from "@/components/ui/separator";
> 11 | import { GitHubHeatmap } from "@/components/github-calendar";
     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  12 | import { getGitHubPortfolioData } from "@/lib/github";
  13 | import { getAllProjects } from "@/lib/mdx";
  14 |

Import map: aliased to relative './src/components/github-calendar' inside of [project]/

https://nextjs.org/docs/messages/module-not-found 
[browser] ./src/app/page.tsx:11:1
Error: Module not found: Can't resolve '@/components/github-calendar'
   9 | } from "@/components/ui/card";
  10 | import { Separator } from "@/components/ui/separator";
> 11 | import { GitHubHeatmap } from "@/components/github-calendar";
     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  12 | import { getGitHubPortfolioData } from "@/lib/github";
  13 | import { getAllProjects } from "@/lib/mdx";
  14 |

Import map: aliased to relative './src/components/github-calendar' inside of [project]/

https://nextjs.org/docs/messages/module-not-found 
[browser] ./src/app/page.tsx:11:1
Error: Module not found: Can't resolve '@/components/github-calendar'
   9 | } from "@/components/ui/card";
  10 | import { Separator } from "@/components/ui/separator";
> 11 | import { GitHubHeatmap } from "@/components/github-calendar";
     | ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  12 | import { getGitHubPortfolioData } from "@/lib/github";
  13 | import { getAllProjects } from "@/lib/mdx";
  14 |

Import map: aliased to relative './src/components/github-calendar' inside of [project]/

https://nextjs.org/docs/messages/module-not-found 
✓ Compiled in 270ms
⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: next/font: warning:
Failed to download Geist from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: next/font: warning:
Failed to download Geist Mono from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


 GET / 200 in 1509ms (next.js: 224ms, application-code: 1285ms)
⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: Error while requesting resource
There was an issue establishing a connection while requesting https://fonts.googleapis.com/css2?family=Geist+Mono:wght@100..900&display=swap

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_a71539c9.module.css
Warning: next/font: warning:
Failed to download Geist from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_a71539c9.module.css
    [next]/internal/font/google/geist_a71539c9.js
    ./src/app/layout.tsx


⚠ [next]/internal/font/google/geist_mono_8d43a2aa.module.css
Warning: next/font: warning:
Failed to download Geist Mono from Google Fonts. Using a fallback font instead.
If you are offline or behind a proxy, self-host the font with next/font/local, or set HTTP_PROXY/HTTPS_PROXY so Next.js can reach fonts.googleapis.com.

Import trace:
  Server Component:
    [next]/internal/font/google/geist_mono_8d43a2aa.module.css
    [next]/internal/font/google/geist_mono_8d43a2aa.js
    ./src/app/layout.tsx


Error: Route "/": Next.js encountered the unstable value `new Date()` in a Client Component.

This value would be evaluated during the prerender, instead of recomputed on each visit.

Ways to fix this:
  - [stream] Wrap the Client Component in `<Suspense fallback={...}>`
  - [defer] Move the read into a `useEffect` or event handler
  - [measure] If the value is for telemetry, use a timing API such as `performance.now()`

Learn more: https://nextjs.org/docs/messages/blocking-prerender-current-time-client
    at GitHubHeatmap (src/components/github-calendar.tsx:10:7)
    at HomePage (src/app/page.tsx:34:9)
   8 |   return (
   9 |     <div className="w-full overflow-x-auto rounded-xl border bg-card p-4">
> 10 |       <GitHubCalendar username={username} blockSize={12} blockMargin={4} />
     |       ^
  11 |     </div>
  12 |   );
  13 | }

```

```src/components/github-calendar.tsx
"use client";

import { GitHubCalendar } from "react-github-calendar";

export function GitHubHeatmap({ username }: { username: string }) {
  if (!username) return null;

  return (
    <div className="w-full overflow-x-auto rounded-xl border bg-card p-4">
      <GitHubCalendar username={username} blockSize={12} blockMargin={4} />
    </div>
  );
}
```

```src/app/globals.css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@plugin "@tailwindcss/typography";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-sans);
  --font-mono: var(--font-geist-mono);
  --font-heading: var(--font-sans);
  --color-sidebar-ring: var(--sidebar-ring);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar: var(--sidebar);
  --color-chart-5: var(--chart-5);
  --color-chart-4: var(--chart-4);
  --color-chart-3: var(--chart-3);
  --color-chart-2: var(--chart-2);
  --color-chart-1: var(--chart-1);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.556 0 0);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
  html {
    @apply font-sans;
  }
}
```

