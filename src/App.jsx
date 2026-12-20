import { useEffect, useState } from 'react'
import Header from './components/Header'
import Home from './pages/Home'
import SimPage from './pages/SimPage'
import About from './pages/About'

function useRoute() {
  const [path, setPath] = useState(() => (window.location.hash || '#/').slice(1) || '/')
  useEffect(() => {
    const onHash = () => {
      setPath((window.location.hash || '#/').slice(1) || '/')
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return path
}

export default function App() {
  const route = useRoute()

  let page
  if (route.startsWith('/sim/')) page = <SimPage id={route.slice(5)} />
  else if (route === '/about') page = <About />
  else page = <Home />

  return (
    <div className="app">
      <Header route={route} />
      {page}
      <footer className="footer">
        <div className="shell footer__inner">
          <span>PRAXIS · Interactive Science Lab</span>
          <span>Built for curious hands. Free, forever.</span>
          <a href="#/">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}
