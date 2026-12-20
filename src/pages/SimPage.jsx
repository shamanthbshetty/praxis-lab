import { Suspense } from 'react'
import { getExperiment, experiments } from '../data/experiments'

export default function SimPage({ id }) {
  const exp = getExperiment(id)

  if (!exp) {
    return (
      <main className="lab-page shell empty-page">
        <span className="section-kicker">404</span>
        <h1>That lab doesn't exist.</h1>
        <p>It may have been renamed. Head back to the collection and pick another.</p>
        <a className="btn btn--primary" href="#/">Browse experiments</a>
      </main>
    )
  }

  const Sim = exp.Component
  const index = experiments.findIndex((e) => e.id === id)
  const next = experiments[(index + 1) % experiments.length]

  return (
    <main className="lab-page shell">
      <div className="lab-head">
        <a className="lab-back" href="#/">← All experiments</a>
        <div className="lab-head__text">
          <span className="section-kicker">{exp.category} <b>·</b> {exp.tag} <b>·</b> {exp.level}</span>
          <h1>{exp.title}</h1>
          <p>{exp.blurb}</p>
        </div>
      </div>

      <Suspense fallback={<div className="lab-loading"><span /> Loading experiment…</div>}>
        <Sim />
      </Suspense>

      <a className="next-lab" href={`#/sim/${next.id}`}>
        <span className="next-lab__label">NEXT EXPERIMENT</span>
        <strong>{next.title}</strong>
        <span className="next-lab__arrow">→</span>
      </a>
    </main>
  )
}
