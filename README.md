# Praxis — Interactive Science Lab

Praxis is an independent, practical-first science lab with an original interface. The catalogue contains 144 NCERT Class 11/12 experiments; catalogue entries clearly distinguish locally rebuilt Praxis interactions from links to source labs.

Live: **https://shamanthbshetty.github.io/praxis-lab/**

## Praxis-built experiments

- **3D Ray Optics Studio** — orbitable lens/mirror stage, principal rays, virtual extensions, draggable object, screen and image readouts.
- **3D Optical Bench Practical** — orbitable metre bench and movable uprights; concave/convex mirrors and lenses; needle or illuminated mesh-box object; screen image; scale and eye/parallax insets; signed u/v calibration; observation table; reciprocal graph; prediction quiz; guided tour; timed mock exam; fullscreen, save and share.
- Simple pendulum, projectile motion, collisions, Ohm's law, refraction/TIR and Young's double slit.

## Catalogue coverage

The browse page includes all **144 entries** with class (11/12), subject, search, card/list views and explicit status. Rebuilt labs run inside Praxis; other entries open their original source experiment in a new tab. They are not represented as Praxis rebuilds.

## Performance

- React + Vite; simulations are code-split and are not downloaded on the catalogue page.
- One `requestAnimationFrame` loop per active canvas/WebGL stage; animation frames don't trigger React renders.
- Three.js and OrbitControls are lazy-loaded with the 3D optics routes.
- Self-hosted Space Grotesk + IBM Plex Mono fonts. No runtime font CDN request.
- GitHub Actions deploys `dist/` to GitHub Pages on pushes to `main`.

## Develop

```bash
npm ci
npm run dev
npm run build
```

## REA

REA (Reverse Engineer Anything) is installed in the user's global OpenCode configuration. The live OpenSim optics bench and Geometric Optics PhET embed were inspected in the built-in browser; REA's browser scenario captured the original optics bench and its cross-origin player iframe. The static JS bundle inventory and catalogue were also analyzed/captured.
