import { useEffect, useState } from 'react'
import Header from './components/Header'
import Home from './pages/Home'
import SimPage from './pages/SimPage'
import About from './pages/About'
import { BasicMathsPage, CuriosityGame, GeneralPage } from './pages/StudyTools'

function readPath() {
  const raw = (window.location.hash || '#/').slice(1) || '/'
  return raw.split('?')[0] || '/'
}

function useRoute() {
  const [path, setPath] = useState(readPath)
  useEffect(() => {
    const onHash = () => {
      setPath(readPath())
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
  else if (route === '/general') page = <GeneralPage />
  else if (route === '/basic-maths') page = <BasicMathsPage />
  else if (route === '/game') page = <CuriosityGame />
  else page = <Home />

  return (
    <div className="app">
      <Header route={route} />
      {page}
      <footer className="footer">
        <div className="shell footer__inner">
          <span>PRAXIS · Interactive Science Lab</span>
          <nav className="footer__links" aria-label="More Praxis pages">
            <a href="#/general">General labs</a>
            <a href="#/basic-maths">Basic maths</a>
            <a href="#/game">Curiosity Run</a>
          </nav>
          <span>Independent rebuild · source links are labelled</span>
          <a href="#/">Back to top ↑</a>
        </div>
      </footer>
    </div>
  )
}
