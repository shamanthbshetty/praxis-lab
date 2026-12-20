export default function About() {
  return (
    <main className="about shell">
      <span className="section-kicker">WHY PRAXIS</span>
      <h1>A lab that keeps up with your hands.</h1>
      <p className="about__lead">
        Praxis is an independent interactive science lab with an original interface and a practical-first focus.
        The optics experiences use real-time 3D; other rebuilt experiments use lightweight canvas simulations.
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
          <p>Experiments are code-split. The 3D engine loads only when an optics lab opens; the catalogue and other labs stay lightweight. Fonts are self-hosted.</p>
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
          <span>Eight Praxis interactions, two 3D optics labs, and a 144-entry source catalogue.</span>
        </div>
        <a className="btn btn--primary" href="#/sim/optics-uprights">Open the optics practical →</a>
      </div>
    </main>
  )
}
