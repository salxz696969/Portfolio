# saovisal.me

My portfolio. A small robot with my face on its screen flies in, reboots, says hello, then guides you through who I am, rides a spinning ring of my tech stack, and drives a car past my experience before landing at the contact form.

**Live:** [saovisal.me](https://saovisal.me) (English and Khmer, switch with the EN / ខ្មែរ button) · Terminal version: [portfolio-tui.saovisal.me](https://portfolio-tui.saovisal.me)

## Built with

Next.js 16 (App Router, static export) · TypeScript · three.js · GSAP ScrollTrigger · Lenis · CSS Modules · Vitest

- The 3D tour loads a rigged robot and car. It has built-in fallbacks for both.
- Every section is server-rendered HTML, so the content works without WebGL or JavaScript. The 3D tour loads afterwards and falls back to a plain layout if it can't start.
- English and Khmer on one page: the switcher changes the text, the robot's speech and the 3D labels in place and remembers the choice.

## Develop

Requires Node 22+ and pnpm.

```sh
pnpm install
pnpm dev        # http://localhost:3210
pnpm check      # typecheck, lint, tests
```

Text lives in `src/i18n/dictionaries/`; the stack and experience lists live in `src/content/`. See [AGENTS.md](AGENTS.md) for how the tour engine fits together.

## Deploy

GitHub Actions runs type checking, lint, tests, and a build. Vercel's GitHub
integration deploys `main` to production and creates previews for other branches.
The Next.js project exports static files and uses Node.js 22 on Vercel.

`saovisal.me` is the primary domain. `www.saovisal.me` redirects to it. DNS stays
with Namecheap. The Vercel project uses `NEXT_PUBLIC_ROBOT_MODEL_URL` to load the
model from Vercel Blob. See [Robot model](scripts/robot-model/README.md) to update it.
