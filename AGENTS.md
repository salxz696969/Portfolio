<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# AGENTS.md

Sao Visal's portfolio (saovisal.me): a one-page site where a 3D robot with Visal's face on its screen guides visitors through **greeting → who I am → tech stack → experience → contact**. One URL; an EN / ខ្មែរ switcher changes the language in place.

## Commands

```sh
pnpm dev         # next dev on http://localhost:3210
pnpm check       # typecheck + lint + unit tests (run before every commit)
pnpm test        # vitest (pure scene maths)
pnpm make:icons  # rebuild src/app/icon.png + apple-icon.png from public/profile.jpg
```

Never run `pnpm build` on the laptop (full frontend builds freeze it). CI builds every push; the VPS builds the release.

## Stack

Next.js 16 App Router, static export (`output: "export"`), TypeScript (strict), CSS Modules, three.js, GSAP ScrollTrigger, Lenis. Fonts via `next/font`: Be Vietnam Pro + DM Mono, Kantumruy Pro for Khmer. Design tokens (deep navy `#040e21`, azure `#2aa6e8`, no neon glow) are in `src/styles/globals.css` and match the default "azure" palette in `src/scene/palette.ts`; change both together.

## Layout

```
src/app/             layout, page, not-found, sitemap, robots, fonts
src/components/      one component per section; site/Portfolio.tsx composes them
src/content/         facts shared by all languages (links, stack, experience stops)
src/i18n/            Dictionary type, en.ts / km.ts (all wording), LocaleProvider
src/scene/           the 3D tour engine, framework-free TypeScript
deploy/              nginx config for the image, VPS scripts and systemd units
```

## Languages

- The static HTML is English. `i18n/LocaleProvider.tsx` (client) holds the current language; `useLocale()` gives `{ locale, dict, setLocale }`. `site/Portfolio.tsx` passes `dict` down to the sections, so they re-render on a switch.
- The choice is saved in `localStorage` (`locale`); with none saved, a Khmer browser gets Khmer (`preferredLocale()` in `i18n/config.ts`). The boot script in `site/Document.tsx` applies the same rule before paint and hides the text (`html[data-locale-pending]`) until the provider has switched it. Keep the two rules in sync.
- The provider also sets `<html lang>` / `data-locale` (Khmer typography in CSS keys off `html[data-locale="km"]`) and `document.title`.
- A switch calls `TourHandle.setCopy()`: the robot's lines and the ring's canvas labels change and ScrollTrigger re-measures, without restarting the tour.

## How the tour works

- `components/tour/Tour.tsx` lazy-loads `src/scene` after hydration and calls `createTour()`. Sections are prerendered HTML; the engine only reads layout and sets styles (inline transforms/opacity and `data-active` attributes that React never renders, so the two don't fight).
- **Contract between React and the engine** (data attributes): `[data-tour-anchor="hero|about|ring|rail|contact"]` placeholders the robot/ring glue to, `#stack` and `#experience` (pinned by ScrollTrigger), `#projects` (not pinned), `[data-tour-project]`, `[data-tour-shot]`, `[data-tour-tick]`, `[data-tour-card]`, `[data-tour-progress-item]`, `[data-tour-nav]`. Renaming one breaks the tour; `Tour` constructor throws if any is missing. Two more are looked up only when used: `[data-tour-viewer]` (the open gallery viewer's screenshot) and the galleries' `tour:gallery-step` event.
- **Progressive enhancement**: an inline script in `components/site/Document.tsx` sets `html[data-tour="on"]` before paint when WebGL exists. Section CSS is the plain layout by default and switches to the pinned/overlay layout under `html[data-tour="on"]`. If the engine fails, it sets `data-tour="off"` and the plain layout shows.
- **Choreography** (`scene/Tour.ts`): stations `hero → about → ringIn → ringOut → railIn → railOut → carIn → carOut → contact`, each at a scroll offset measured on every ScrollTrigger refresh. The robot lerps between the two surrounding stations' poses, plus a trick per transition (loop, flip, spin into the car, roll out). Robot and ring are children of the camera (placed in camera space from DOM rects); the road and car are world space.
- **Robot on top**: `Stage` has a second transparent canvas over the whole page (`--z-robot`, above the nav) that draws `TOP_LAYER`; the robot is moved onto it everywhere except near the road, where it goes back into the main canvas so the car can hide its legs. The tech-stack touch screen (`HoloDeck.touchScreen`) moves with it, so it stays in front of the robot. Without a second WebGL context everything stays on the main canvas. An invisible handle (`[data-tour-robot-handle]`) over the robot lets visitors drag it; it flies back to its place once the page scrolls.
- **Projects** (`scene/projectRail.ts`, unit-tested): not pinned. A long line runs down the list with the projects on alternate sides, and the page scrolls past the robot, which waits mid-screen beside the line on the side of the current screenshot (`listPosition` from the projects' centres; `railSide` crosses it between projects). It holds a tablet (`HoloDeck.makeTablet`, a child of the robot's root, where its console pose puts the hands), turned up towards its face, and swipes it (`scene/swipe.ts`) whenever the gallery beside it moves on: each gallery fires `tour:gallery-step` (`GALLERY_STEP` in `ProjectGallery.tsx`, `detail.step` ±1 and `detail.index`). The tablet's screen shows that gallery's screenshots (read from its `[data-tour-gallery]` strip), sliding along with it, and the robot swipes across the picture itself. Moving on to the next project it swipes up the tablet (`TourRobot.swipeUp`) as the new gallery rises in from below, and down for the previous one. The page sees the tablet from behind, so its texture is unflipped to read upright from there. Each project has a screenshot gallery (`components/sections/ProjectGallery.tsx`): it slides on by itself, and tapping it or its expand button opens a full-size viewer, a modal `<dialog>`. The browser draws that above the whole page, so while it is open (`html[data-gallery-open]`) `Stage.mountTop` moves the top canvas into it and the robot flies over to hover at the top right of the screenshot (`[data-tour-viewer]`), swiping its tablet as you browse.
- **Drive** (`scene/drivePath.ts`, `scene/roadPath.ts`, both unit-tested): seen from the side, the road runs left to right and cuts diagonally to the back before one stop and to the front before the next, with a straight at every stop. Scroll sets where the car should be (a steady pace, no stops at the signs); the car and the camera get there on a critically damped spring (`springTo` in `math.ts`), so they pull away and brake smoothly, and the body only pitches gently (no idle shake). Each card pops up (on a timer, not scroll) while the car is near its sign. In the car the robot is bolted to the seat (no smoothing), so fast scrolling can't leave it outside; it jumps clear of the car before standing up to leave. While driving it watches the road; as the car stops it turns its face to the camera, however the car is angled (the camera's direction is worked out every frame), and because its head is wider than the gap to the steering wheel, the column tips down at its dashboard hinge (`Car.dropWheel`) with the hands following (`TourRobot.wheelDrop`). The seats have low backs and no headrests so the turned head clears them too. The camera never moves sideways (camera-space robot and ring): `Tour.followCar` slides the world group instead and zooms the lens (`Stage.setZoom`) when the car is on a back straight. Signs, lamps and buildings stand only on the far side of the road. Cards are DOM, positioned each frame from the projected sign (one shared spot on phones).
- **Tech stack** (`scene/HoloDeck.ts`, `scene/deckLayouts.ts`, unit-tested): flat hologram panels, one per group, glide right to left at a steady pace with the scroll (no stops). `DeckDesign` picks the layout. The default **drum** designs (`scene/HoloDrum.ts`: drum, prism, halo, arc) put every group on one band round a drum that turns rigidly with the scroll (`drumAngle`, no wobble), the near side fully lit and only the far side dimmed (no per-group fading, which leaves seams); the robot stands beside it at its touch screen (inside it for the arc). On the touch screen (only "<" and ">") the robot swipes like on a tablet while the drum turns: `scene/swipe.ts` (unit-tested) gives the finger's place and touch through a stroke, `Tour.updateDeck` chains strokes the way the drum turns, and the robot's arm follows through `TourRobot.swipe`/`touch` (`CONSOLE_REACH` in `ModelRobot.ts`). The panel designs (circle, carousel, slides, cards, strip, wheel) are each a pure, continuous function of a panel's offset from the front (`placePanel`). In the **circle** the screens stand on a ring round the robot (the front one behind and above it); the robot faces the viewer at the same touch screen. In the other designs it presents them from the right, well clear of the panels (below them on narrow screens), working a control pad that beams to the front panel. `HoloDeck.robotStance()` says which. The `ring` anchor and `#stack` names are kept from the old ring.
- **Palettes** (`scene/palette.ts`): one palette sets both the page's CSS variables (`--accent`, `--accent-rgb`, `--glow`, …) and the scene's colours; `glow` 0 turns the neon off. The scene reads it when built, so a palette switch rebuilds the tour. Use `rgb(var(--accent-rgb) / a)` for accent tints in CSS, never a literal colour.
- **Design choice**: `components/tour/Tour.tsx` fixes the tech-stack design (`DECK_DESIGN`, "drum") and the palette (`DEFAULT_PALETTE`). The other designs and palettes still exist in `scene/`; visitors get no picker. Under `pnpm dev` only, a "Colours" button (bottom right, `components/dev/ColorTuner.tsx`) opens a tuning panel: a base palette, glow, a hue/saturation/lightness shift per colour set (background, primary, text, tint) and a picker per colour. Page colours change at once; the tour is rebuilt (keeping the scroll position) once the controls rest. The tuning is kept in `localStorage` (`dev-palette-tuning`) and the copy buttons give it as a `PALETTES` entry and as the `:root` block of `globals.css`, to paste in by hand. Production builds leave the panel out (`NODE_ENV` check in `site/Portfolio.tsx`).
- **Header and pop-ups**: `nav/Nav.tsx` is the top bar (the `~/sao-visal_` wordmark; language switch and "View CV" on the right) plus the section rail down the left edge (it also stands in for the tech stack's group list). Desktop `--gutter` is 100px to leave room for the rail. `overlays/Overlays.tsx` holds the pop-up panels (modal `<dialog>`s): the CV (`public/Sao_Visal_CV.pdf` in an iframe; phones get open/download buttons) and the quick message form (also opened by the email icon). Open one with `useOpenOverlay()`. GitHub and LinkedIn links open in a new tab: both sites refuse to be framed. While one is open, `html[data-modal-open]` stops the page scroll (the tour stops Lenis). nginx lets only this site frame PDFs (`deploy/nginx/site.conf`).
- Robot face: `scene/FaceScreen.ts` draws the boot log and the eyes (or, in the "photo" style, `public/profile.jpg`) on a canvas texture.
- Robot body: `scene/ModelRobot.ts` drives the rigged Robotz model (`public/models/robot.glb`) by blending poses sampled from its pose clip, with the face canvas on its `face_screen` material. `createTour()` loads the model first; if it's missing or unusable the tour uses the built-in `scene/Robot.ts`. Both implement `TourRobot`, the only robot API `Tour` uses.
- Car: `scene/Car.ts` loads Kenney's Car Kit sports hatchback (`public/car/`, CC0, so it is in git). It cuts the roof off in the body's shader (open top, so the robot shows from the side), repaints the paint and trim cells of Kenney's palette texture blue and navy, and adds a right-hand-drive cabin whose steering wheel turns with the road. The robot's hands reach it through `ARM_REACH` in `ModelRobot.ts`; move the two together. Without the model the built-in open-top car is used.
- The model is licensed (Fab Standard License) and **not in git** (`public/models/` is ignored; the repo is public). Rebuild it with Blender as in `scripts/robot-model/README.md`, and never commit it. Production gets it from `/opt/saovisal-portfolio/private-assets/` on the VPS, which `deploy.sh` copies into `public/` before each build. It is meshopt-compressed (`scripts/robot-model/compress-glb.mjs`), and the boot script in `site/Document.tsx` starts downloading both models before three.js loads.

## Content

Edit text in `src/i18n/dictionaries/{en,km}.ts`; add a stack item in `src/content/stack.ts` (icon keys from `simple-icons` slugs or the custom glyphs in `src/lib/icons.ts`); add a project in `src/content/projects.ts` (screenshots in `public/projects/`: `<id>.webp` cover, `<id>/<n>.webp` gallery slides, 1600×1000, fake data only and no unblurred faces of real people; Nakatani is a client's app, so it shows only its cover) and each dictionary's `projects.entries`, with one `shots` caption (the feature it shows) per screenshot, which a test checks; add an experience stop in both `src/content/experience.ts` and each dictionary's `experience.entries`. Khmer text was machine-drafted: have a native speaker review changes.

## Deployment

The site runs on the VPS (`camcyber-ai-vps`, `/opt/saovisal-portfolio`); Vercel is no longer used. GitHub Actions (`.github/workflows/ci-cd.yml`): every push runs typecheck, lint, tests and `next build`; pushes to `main` then SSH to the VPS with a key that is locked to `deploy.sh --github`. `deploy.sh` fetches the commit from GitHub, builds the Docker image (static export served by unprivileged nginx), smoke-tests it on loopback and rolls back on failure. To deploy by hand: `ssh camcyber-ai-vps /opt/saovisal-portfolio/deploy.sh <full sha>`.

`deploy.sh`, `ingress-sync.sh` and `compose.yml` run from `/opt/saovisal-portfolio`, not from the release, so after changing anything in `deploy/vps/`, copy it to the server by hand.

The VPS is shared with other production services. The site's container joins the existing reverse proxy's network; `ingress-sync.sh` installs a conf.d vhost into that proxy (checked with `nginx -t`, rolled back on failure) and a timer re-installs it. Server-specific names live only in `/opt/saovisal-portfolio/.env` (see `deploy/vps/env.example`); keep them out of the repo, which is public. Never edit or restart the other stacks' containers from this project.
