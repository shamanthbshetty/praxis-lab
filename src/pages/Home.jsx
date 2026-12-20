import { useMemo, useState, useEffect } from 'react'
import { experiments } from '../data/experiments'
import catalogue from '../data/catalogue.json'
import CardArt from '../components/CardArt'

const subjects = ['All', 'Physics', 'Chemistry', 'Mathematics', 'Biology']
const classFromHash = () => {
  const match = window.location.hash.match(/^#\/class\/(11|12)/)
  return match ? match[1] : 'All'
}
const subjectFromHash = () => {
  const query = window.location.hash.split('?')[1] || ''
  return new URLSearchParams(query).get('subject') || 'All'
}

// Maps reference catalogue entries to Praxis-built interactions. Everything else
// stays clearly marked as a source lab rather than pretending to be rebuilt.
const localRoutes = {
  'optics-bench': 'optics-uprights',
  'geometric-optics-basics-phet': 'optics-bench',
  'pendulum-lab': 'pendulum',
  'pendulum-lab-phet': 'pendulum',
  'launch-lab-projectile-playground': 'projectile',
  'projectile-motion-phet': 'projectile',
  'collision-arena-lab': 'collision',
  'collision-lab-phet': 'collision',
  'ohms-law-phet': 'ohms-law',
  'bending-light-phet': 'refraction',
  'refraction-lab': 'refraction',
  'wave-interference-phet': 'double-slit',
  'custom-sub-wave-optics-youngs': 'double-slit',
}
const localIds = new Set(experiments.map((e) => e.id))

export default function Home() {
  const [query, setQuery] = useState('')
  const [grade, setGrade] = useState(classFromHash)
  const [subject, setSubject] = useState(subjectFromHash)
  const [view, setView] = useState('cards')

  useEffect(() => {
    const onHash = () => {
      setGrade(classFromHash())
      setSubject(subjectFromHash())
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalogue.filter((e) => {
      const g = grade === 'All' || String(e.grade) === grade
      const s = subject === 'All' || e.subject === subject
      const terms = `${e.title} ${e.subject} ${e.id} class ${e.grade}`.toLowerCase()
      return g && s && (!q || terms.includes(q))
    })
  }, [query, grade, subject])

  return (
    <main>
      <section className="hero shell">
        <div className="hero__glow" aria-hidden="true" />
        <div className="hero__content">
          <span className="eyebrow"><span className="eyebrow__dot" /> A PRACTICAL-FIRST SCIENCE LAB</span>
          <h1>Science you can <em>touch.</em></h1>
          <p className="hero__lead">
            Explore the full 144-lab NCERT catalogue, then step into our interactive 3D optics practical.
            Set up the apparatus, remove parallax, take readings and sit a timed mock exam.
          </p>
          <div className="hero__stats">
            <div><strong>144</strong><span>catalogued labs</span></div>
            <div><strong>2<small>×</small></strong><span>3D optics benches</span></div>
            <div><strong>10<small>min</small></strong><span>mock practical exam</span></div>
          </div>
          <a className="btn btn--primary hero__start" href="#/sim/optics-uprights">Enter the optics practical →</a>
        </div>
        <div className="hero__glyph" aria-hidden="true">
          <div className="orbit orbit--1"><i /></div>
          <div className="orbit orbit--2"><i /></div>
          <div className="orbit orbit--3"><i /></div>
          <span className="hero__glyph-core" />
        </div>
      </section>

      <section className="browse shell featured" id="featured">
        <div className="browse__head">
          <div><span className="section-kicker">BUILT IN PRAXIS</span><h2>Start hands-on</h2></div>
          <span className="collection-note">Live interactions · no external simulation required</span>
        </div>
        <div className="grid">
          {experiments.map((e) => (
            <a key={e.id} className={`card card--${e.accent}`} href={`#/sim/${e.id}`}>
              <div className="card__art"><CardArt type={e.art} /></div>
              <div className="card__body">
                <div className="card__meta"><span>{e.category}</span><span>{e.level}</span></div>
                <h3>{e.title}</h3>
                <p>{e.blurb}</p>
                <span className="card__cta">Open Praxis lab <i>→</i></span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section className="browse shell library" id="browse">
        <div className="browse__head">
          <div><span className="section-kicker">REFERENCE INDEX · 144 LABS</span><h2>Browse the catalogue</h2></div>
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search labs…" aria-label="Search all 144 labs" />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
          </label>
        </div>

        <div className="library__filters">
          <div className="filter-group" role="group" aria-label="Filter by class">
            <span>CLASS</span>
            {['All', '11', '12'].map((g) => <button key={g} className={grade === g ? 'is-active' : ''} onClick={() => setGrade(g)}>{g === 'All' ? 'All classes' : `Class ${g}`}</button>)}
          </div>
          <div className="filter-group" role="group" aria-label="Filter by subject">
            <span>SUBJECT</span>
            {subjects.map((s) => <button key={s} className={subject === s ? 'is-active' : ''} onClick={() => setSubject(s)}>{s}</button>)}
          </div>
          <div className="library__tools">
            <span>{results.length} labs</span>
            <button className={view === 'cards' ? 'is-active' : ''} onClick={() => setView('cards')}>Cards</button>
            <button className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}>Compact list</button>
          </div>
        </div>

        {results.length ? (
          <div className={view === 'cards' ? 'catalogue-grid' : 'catalogue-list'}>
            {results.map((e) => {
              const localId = localRoutes[e.id]
              const playable = localId && localIds.has(localId)
              const href = playable ? `#/sim/${localId}` : `https://opensim.in/simulation/${e.id}`
              return (
                <a
                  key={e.id}
                  className={`catalogue-item ${playable ? 'catalogue-item--local' : ''} ${view === 'list' ? 'catalogue-item--row' : ''}`}
                  href={href}
                  target={playable ? undefined : '_blank'}
                  rel={playable ? undefined : 'noreferrer'}
                >
                  <span className={`catalogue-item__subject subject--${e.subject.toLowerCase()}`}>{e.subject}</span>
                  <span className="catalogue-item__title">{e.title}</span>
                  <span className="catalogue-item__meta">Class {e.grade}</span>
                  <span className="catalogue-item__status">{playable ? 'Praxis interactive ↗' : 'Open source lab ↗'}</span>
                </a>
              )
            })}
          </div>
        ) : (
          <div className="empty"><strong>No labs match that search.</strong><span>Try another title or clear a filter.</span></div>
        )}
        <p className="library__disclaimer">The catalogue index is provided for discovery. “Praxis interactive” opens a locally rebuilt lab; “Open source lab” takes you to the original experiment. We don’t label a source link as a Praxis rebuild.</p>
      </section>
    </main>
  )
}
