# FrostPlay

FrostPlay is a browser-game hub built with Vite, React, TypeScript, and Tailwind CSS. Games are first-party React experiences rendered directly inside the hub; the catalog lists only games that have a working play experience.

## Get started

```bash
npm install
npm run dev
```

Create a production build with `npm run build`, then preview it with `npm run preview`. `npm run lint` checks the project with ESLint.

## Games

**Icebound Courier** is a keyboard- and touch-playable crate-delivery puzzle. Push every crate onto a depot, then reach the exit. It includes seven levels, move counting, undo, restart, and level completion.

**Aurora Lines** is a route-building puzzle. Trace a path around ice walls to connect the source to the beacon. It includes five hand-built mazes, keyboard and touch movement, hints, undo, and restart.

**Comet Keeper** is an arcade survival game. Dodge incoming asteroids while the ship auto-targets threats, and collect crystals for bonus points. Survive three escalating waves using keyboard or touch controls.

**Frost Runner** is an endless runner across a frozen trail. Jump over ice spikes, slide under frost gates, collect shards, and see how far you can go. The run speeds up over time and supports keyboard and touch controls.

**Neon Puzzle** is a touch-friendly block-matching puzzle. Select connected groups of three or more matching neon blocks, clear them, and let the grid fall. Complete five signal levels by reaching each remaining-block target.

**Cyber Defense** is a fictional network-defense strategy game. Place firewall, monitor, and sentinel nodes around a simulated route, earn credits by containing threat waves, and protect the network core through three rounds. The game is entirely self-contained and does not interact with real systems.

Open the games from the library or visit `/games/icebound-courier`, `/games/aurora-lines`, `/games/comet-keeper`, `/games/frost-runner`, `/games/neon-puzzle`, and `/games/cyber-defense` in the app.

## Adding a game

1. Implement the complete game as a React component under `src/components/games/`.
2. Provide responsive controls, clear instructions, and complete start/restart/win or loss flows.
3. Add its metadata to `src/lib/games.ts` only after the in-hub experience is playable.
4. Wire its slug to a component in `src/pages/GamePage.tsx`.
5. Test keyboard and touch interaction at desktop and mobile sizes, then run `npm run lint` and `npm run build`.

The shared play page is the place for consistent hub navigation and game context. Do not list placeholders, unsupported features, or games that only load as static thumbnails.

## Hosting and PWA

The Vite base path, app router, service worker, and web app manifest are configured for GitHub Pages at `/frostplay-hub/`. The deployment workflow publishes an SPA fallback so direct links and refreshes on game routes continue to work. If hosting at a different path, update the base and PWA paths together. The service worker precaches the built app shell; verify installed/offline behavior on the deployment target before making offline-play claims.
