export default function Header({ route, onHome }) {
  const inLab = route.startsWith('/sim/')
  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <a className="brand" href="#/" onClick={onHome} aria-label="Praxis home">
          <span className="brand__mark" aria-hidden="true">
            <span /><span /><span />
          </span>
          <span className="brand__name">PRAXIS</span>
          <span className="brand__sub">INTERACTIVE LAB</span>
        </a>

        <nav className="nav" aria-label="Primary">
          <a href="#/" className={route === '/' ? 'is-active' : ''}>All labs</a>
          <a href="#/?cat=Optics" className={route.includes('cat=Optics') ? 'is-active' : ''}>Optics</a>
          <a href="#/about" className={route === '/about' ? 'is-active' : ''}>About</a>
        </nav>

        {inLab ? (
          <a className="header-cta" href="#/">← All experiments</a>
        ) : (
          <a className="header-cta" href="#/sim/optics-bench">Start experimenting →</a>
        )}
      </div>
    </header>
  )
}
