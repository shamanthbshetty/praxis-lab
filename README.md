# Praxis — Interactive Science Lab

A fast, original take on the interactive NCERT-style science lab. Everything is drawn on a plain 2D canvas and driven by real equations — no heavy 3D engine, no waiting.

Live: **https://shamanthbshetty.github.io/praxis-lab/**

## Experiments

| Category | Lab |
| --- | --- |
| Optics | Lens & Mirror Bench (draggable object, principal rays) |
| Optics | Optical Bench with Uprights (draggable candle / lens / screen) |
| Mechanics | Simple Pendulum (live angle trace, T² relationship) |
| Mechanics | Projectile Launcher |
| Mechanics | Collision Lab (elastic / sticky) |
| Electricity | Ohm's Law Circuit |
| Waves | Refraction & Snell's Law (incl. total internal reflection) |
| Waves | Young's Double Slit |

## Why it is fast

- React + Vite, with each experiment code-split into its own ~2–6 kB chunk.
- Animations run in a single `requestAnimationFrame` loop per canvas; React never re-renders for frames.
- Fonts (Space Grotesk + IBM Plex Mono) are self-hosted — zero external requests.
- Simulations are 2D canvas, not WebGL/three.js.

## Develop

```bash
npm install
npm run dev
```

## Deploy

Pushes to `main` trigger `.github/workflows/deploy.yml`, which builds and publishes to GitHub Pages.

## Install REA (optional, for reverse-engineering work)

The REA skill and MCP server were installed from GitHub into `~/.config/opencode`.
Verify with `node ~/.config/opencode/rea/node_modules/rea-agents/scripts/rea.mjs mcp doctor`.
