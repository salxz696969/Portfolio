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

Pushing to `main` runs CI and then deploys to my VPS (see `.github/workflows/ci-cd.yml` and `deploy/vps/`). The image is a static export served by unprivileged nginx. DNS is with Namecheap.

Required repository secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`.

The licensed robot model isn't in the repo; see [Robot model](scripts/robot-model/README.md) for how the server gets it.
