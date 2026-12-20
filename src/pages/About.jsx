export default function About() {
  return (
    <main className="about shell">
      <span className="section-kicker">WHY PRAXIS</span>
      <h1>A lab that keeps up with your hands.</h1>
      <p className="about__lead">
        Praxis is an independent, lightweight take on the interactive science lab. Every experiment is drawn
        on a canvas and driven by real equations — no heavy 3D engine, no waiting for a spinner.
      </p>

      <div className="about__grid">
        <article>
          <span className="about__num">01</span>
          <h3>Instant feedback</h3>
          <p>Parameters update the physics on the next frame. Drag an object and the rays, traces and readouts follow immediately.</p>
        </article>
        <article>
          <span className="about__num">02</span>
          <h3>Built for speed</h3>
          <p>Experiments are code-split and rendered with plain canvas. The whole app works offline after first load and ships no large libraries.</p>
        </article>
        <article>
          <span className="about__num">03</span>
          <h3>Its own identity</h3>
          <p>A custom type system and a dark, focused interface — designed for long experiments without visual noise.</p>
        </article>
      </div>

      <div className="about__cta">
        <div>
          <strong>Ready to try one?</strong>
          <span>Eight experiments, two of them optics — including a full uprights bench.</span>
        </div>
        <a className="btn btn--primary" href="#/sim/optics-bench">Open the optics bench →</a>
      </div>
    </main>
  )
}
