import { Suspense } from 'react'
import { getExperiment, experiments } from '../data/experiments'
import catalogue from '../data/catalogue.json'

export default function SimPage({ id }) {
  const exp = getExperiment(id)

  if (!exp) {
    const source = catalogue.find((e) => e.id === id)
    if (!source) {
      return (
        <main className="lab-page shell empty-page">
          <span className="section-kicker">404</span>
          <h1>That lab doesn't exist.</h1>
          <p>It may have been renamed. Head back to the collection and pick another.</p>
          <a className="btn btn--primary" href="#/">Browse experiments</a>
        </main>
      )
    }
    return (
      <main className="lab-page shell external-lab">
        <a className="lab-back" href="#/">← All labs</a>
        <div className="external-lab__body">
          <span className="section-kicker">SOURCE CATALOGUE · CLASS {source.grade} · {source.subject}</span>
          <h1>{source.title}</h1>
          <p>This experiment is listed in the Praxis index, but doesn’t have a local interactive rebuild yet. Open the source lab to run the original experiment.</p>
          <div className="external-lab__actions">
            <a className="btn btn--primary" href={`https://opensim.in/simulation/${source.id}`} target="_blank" rel="noreferrer">Open source lab ↗</a>
            <a className="btn btn--ghost" href="#/">Back to catalogue</a>
          </div>
          <p className="note">Praxis-built labs are marked “Praxis interactive” in the catalogue. This page does not imitate or embed the source lab.</p>
        </div>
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
