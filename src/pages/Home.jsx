import { useMemo, useState, useEffect } from 'react'
import { experiments, categories } from '../data/experiments'
import CardArt from '../components/CardArt'

function readCat() {
  return new URLSearchParams(window.location.hash.split('?')[1] || '').get('cat') || 'All'
}

export default function Home() {
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState(readCat)

  useEffect(() => {
    const onHash = () => setCat(readCat())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return experiments.filter((e) => {
      const matchesCat = cat === 'All' || e.category === cat
      const matchesQuery = !q || `${e.title} ${e.tag} ${e.blurb} ${e.category}`.toLowerCase().includes(q)
      return matchesCat && matchesQuery
    })
  }, [query, cat])

  return (
    <main>
      <section className="hero shell">
        <div className="hero__glow" aria-hidden="true" />
        <div className="hero__content">
          <span className="eyebrow"><span className="eyebrow__dot" /> A FASTER WAY TO LEARN PHYSICS</span>
          <h1>Science you can <em>touch.</em></h1>
          <p className="hero__lead">
            Interactive labs that respond the instant you do. Drag, tweak, and watch the physics happen —
            no waiting, no clutter.
          </p>
          <div className="hero__stats">
            <div><strong>{experiments.length}</strong><span>live experiments</span></div>
            <div><strong>60<small>fps</small></strong><span>smooth canvas</span></div>
            <div><strong>0<small>kb</small></strong><span>heavy 3D libs</span></div>
          </div>
        </div>
        <div className="hero__glyph" aria-hidden="true">
          <div className="orbit orbit--1"><i /></div>
          <div className="orbit orbit--2"><i /></div>
          <div className="orbit orbit--3"><i /></div>
          <span className="hero__glyph-core" />
        </div>
      </section>

      <section className="browse shell" id="browse">
        <div className="browse__head">
          <div>
            <span className="section-kicker">THE COLLECTION</span>
            <h2>Pick an experiment</h2>
          </div>
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search experiments…"
              aria-label="Search experiments"
            />
            {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
          </label>
        </div>

        <div className="chips" role="group" aria-label="Filter by category">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className={c === cat ? 'is-active' : ''}
              onClick={() => setCat(c)}
            >
              {c}
            </button>
          ))}
          <span className="chips__count">{list.length} shown</span>
        </div>

        {list.length ? (
          <div className="grid">
            {list.map((e) => (
              <a key={e.id} className={`card card--${e.accent}`} href={`#/sim/${e.id}`}>
                <div className="card__art"><CardArt type={e.art} /></div>
                <div className="card__body">
                  <div className="card__meta"><span>{e.category}</span><span>{e.level}</span></div>
                  <h3>{e.title}</h3>
                  <p>{e.blurb}</p>
                  <span className="card__cta">Open lab <i>→</i></span>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <div className="empty">
            <strong>No experiments found.</strong>
            <span>Try a different search or category.</span>
          </div>
        )}
      </section>
    </main>
  )
}
