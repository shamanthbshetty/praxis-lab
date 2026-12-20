import { lazy } from 'react'

/**
 * The simulation catalogue. Components are code-split so the home screen
 * stays tiny and each experiment only downloads when it is opened.
 */
export const experiments = [
  {
    id: 'optics-bench',
    title: 'Lens & Mirror Bench',
    category: 'Optics',
    tag: 'Ray optics',
    blurb: 'Trace principal rays through converging and diverging lenses and mirrors. Drag the object to watch the image move.',
    accent: 'lime',
    art: 'lens',
    level: 'Class 12',
    Component: lazy(() => import('../sims/OpticsBench.jsx')),
  },
  {
    id: 'optics-uprights',
    title: 'Optical Bench with Uprights',
    category: 'Optics',
    tag: 'Practical',
    blurb: 'A real bench: slide the candle, lens and screen uprights along the rail and focus a sharp image on the screen.',
    accent: 'amber',
    art: 'rail',
    level: 'Class 12',
    Component: lazy(() => import('../sims/OpticsUprights.jsx')),
  },
  {
    id: 'pendulum',
    title: 'Simple Pendulum',
    category: 'Mechanics',
    tag: 'Oscillations',
    blurb: 'Swing a bob, tune length and gravity, and watch the live angle trace. Discover why T² is proportional to L.',
    accent: 'blue',
    art: 'pendulum',
    level: 'Class 11',
    Component: lazy(() => import('../sims/Pendulum.jsx')),
  },
  {
    id: 'projectile',
    title: 'Projectile Launcher',
    category: 'Mechanics',
    tag: 'Motion',
    blurb: 'Set speed and angle, then launch. The predicted arc updates instantly as you tune the parameters.',
    accent: 'lime',
    art: 'projectile',
    level: 'Class 11',
    Component: lazy(() => import('../sims/Projectile.jsx')),
  },
  {
    id: 'collision',
    title: 'Collision Lab',
    category: 'Mechanics',
    tag: 'Momentum',
    blurb: 'Crash two carts. Switch between elastic and sticky collisions and watch momentum and energy bookkeeping.',
    accent: 'amber',
    art: 'collision',
    level: 'Class 11',
    Component: lazy(() => import('../sims/Collision.jsx')),
  },
  {
    id: 'ohms-law',
    title: "Ohm's Law Circuit",
    category: 'Electricity',
    tag: 'Circuits',
    blurb: 'Dial voltage and resistance and see charge carriers speed up or slow down in a live circuit.',
    accent: 'blue',
    art: 'circuit',
    level: 'Class 12',
    Component: lazy(() => import('../sims/OhmsLaw.jsx')),
  },
  {
    id: 'refraction',
    title: 'Refraction & Snell’s Law',
    category: 'Waves',
    tag: 'Optics',
    blurb: 'Send a beam across a boundary, bend it with two media, and find the critical angle for total internal reflection.',
    accent: 'lime',
    art: 'refraction',
    level: 'Class 12',
    Component: lazy(() => import('../sims/Refraction.jsx')),
  },
  {
    id: 'double-slit',
    title: 'Young’s Double Slit',
    category: 'Waves',
    tag: 'Interference',
    blurb: 'Change wavelength, slit separation and screen distance to build the interference fringe pattern in real time.',
    accent: 'amber',
    art: 'waves',
    level: 'Class 12',
    Component: lazy(() => import('../sims/DoubleSlit.jsx')),
  },
]

export const categories = ['All', 'Optics', 'Mechanics', 'Electricity', 'Waves']

export const getExperiment = (id) => experiments.find((e) => e.id === id)
