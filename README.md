# Sports and Society: The Oligarchy in Sports

**By Sayf Elkousy**

## About

An explorable 3D sports city made for *Sports and Society* (Duke, Fall 2026). Visitors drive a small
Canada-liveried car through a dense, New York–style neighbourhood of courts, murals, stadiums, a gym and a private
golf club. Five buildings hold exhibits; the rest of the city is there to drive through and look at.

## Explore Mode

The default. Press **Enter Sports City**, then drive. When the car reaches an exhibit (each has a numbered
*EXHIBIT 0X* sign by its entrance), a prompt appears: press **E**, click **Enter exhibit**, or click the building. The
exhibit plays step by step, with its sources named under the text they support; at the end, **Return to city** puts
you back in the car.

## Presentation Mode

The button at the top right, or **P**. Shows all five exhibits in order, then a final screen, with no driving.
**Back**, **Next** and **Exit** are the only controls. It uses the same exhibit presentation as Explore Mode; the only
difference is that each exhibit ends with **Next exhibit** instead of **Return to city**.

## Controls

All of these were tested in the browser.

| Drive | |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake, then reverse |
| A / ← | Steer left |
| D / → | Steer right |
| Shift | Boost |
| Space | Brake |

| Camera | |
| --- | --- |
| Drag | Turn the camera |
| Mouse wheel | Zoom |

| Interact | |
| --- | --- |
| E / Enter | Enter the exhibit you are next to |
| Click an exhibit building | Enter it |
| Click the street | The car drives there by itself |

| Other | |
| --- | --- |
| P | Presentation Mode |
| M | City map |
| R | Reset the car to the nearest exhibit |
| H / ? (or the ? button) | Controls |
| Esc | Close, or open the menu and settings (sound, captions, motion, graphics quality) |

| In an exhibit or Presentation Mode | |
| --- | --- |
| → / Space | Next |
| ← | Back |
| Esc | Exit |

Touch screens get a joystick, **Boost** and **Brake** buttons, and an **Enter** button next to an exhibit.
Reduced-motion settings (from the operating system, or the menu) replace camera flights with cuts.

## Exhibits

1. The Gulf States Buying Sports (Soccer Stadium)
2. The UFC Monopoly (Kroc Gym)
3. The NFL Owners (Football Stadium)
4. Golf Romance: The Trump Family and the Saudi Royals (The Clubhouse)
5. The Sports Megaphone (Sports Media District)

The exhibit text and sources live in `src/content/exhibits.ts`. Cameras and what the city does during each step are in
`src/content/presentation.ts`.

## Running locally

Requires Node.js 20.19 or newer (Node 24 recommended) and npm.

```bash
npm install
npm run dev
```

Then open http://localhost:5180.

## Production build

```bash
npm run build
```

This type-checks, builds the site into `dist/` (open `dist/index.html` through any static web server), and also
writes `Sports-and-Society.html`, a single self-contained file that opens by double-click with no server.

```bash
npm run preview   # serves dist/ at http://localhost:5181
npm test          # unit tests: city plan, physics, routing, content, presentation order
```

## Deployment

The project is set up for **GitHub Pages via GitHub Actions** (`.github/workflows/deploy-pages.yml`): every push to
`main` installs, tests, builds and publishes `dist/`. The workflow runs when this folder is the root of a GitHub
repository. One-time setup on GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. The site is
then at `https://<username>.github.io/<repository>/`.

Asset paths are relative (`base: './'` in `vite.config.ts`) and every view is a hash route (`#/`, `#/exhibit/ufc`), so
the site works under any repository path and a refresh never returns a 404.

Direct links: `#/exhibit/soccer`, `#/exhibit/ufc`, `#/exhibit/football`, `#/exhibit/golf`, `#/exhibit/media` (or
`#/exhibit/1` to `#/exhibit/5`), and `#/map`.

## Technical notes

React 19 and TypeScript for the interface; Three.js (WebGL) for the city, which is generated in the browser at load
(buildings, murals and textures are drawn procedurally, plus a few photographs in `src/assets`); Vite 8 for building;
Vitest for tests. If a computer cannot run WebGL, the site falls back to an illustrated map with every exhibit.

| What | Where |
| --- | --- |
| Exhibit text and sources | `src/content/exhibits.ts` |
| Exhibit cameras and city actions | `src/content/presentation.ts`, `src/game/present/actions.ts` |
| The one exhibit presentation (both modes) | `src/game/present/Presentation.tsx` |
| Opening screen, HUD, controls, map, menu | `src/game/Loading.tsx`, `Hud.tsx`, `Panels.tsx`, `Minimap.tsx` |
| City plan, buildings, murals | `src/world/layout.ts`, `city.ts`, `murals.ts`, `heroes.ts` |
| Stadiums, Kroc Gym, the Clubhouse, the oligarchy layer | `src/world/bowl.ts`, `ufc.ts`, `power.ts`, `oligarchy.ts` |
| Car and physics | `src/world/vehicle.ts`, `physics.ts` |
