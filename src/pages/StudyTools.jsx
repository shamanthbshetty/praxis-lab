import { useMemo, useState } from 'react'
import { experiments } from '../data/experiments'
import { Panel, Readout } from '../components/Controls'

function calculate(text) {
  const source = text.replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−]/g, '-')
  const tokens = source.match(/\d*\.?\d+|[()+\-*/%^]/g) || []
  if (!tokens.length || tokens.join('') !== source.replace(/\s+/g, '') || tokens.length > 120) throw new Error('invalid expression')
  let i = 0
  const primary = () => {
    const token = tokens[i++]
    if (token === '(') {
      const n = expression()
      if (tokens[i++] !== ')') throw new Error('missing close paren')
      return n
    }
    if (!token || !/^\d*\.?\d+$/.test(token)) throw new Error('expected number')
    return Number(token)
  }
  const power = () => {
    const left = primary()
    if (tokens[i] !== '^') return left
    i++
    const exponent = unary()
    if (Math.abs(exponent) > 100) throw new Error('exponent too large')
    return left ** exponent
  }
  const unary = () => {
    if (tokens[i] === '+') { i++; return unary() }
    if (tokens[i] === '-') { i++; return -unary() }
    return power()
  }
  const term = () => {
    let n = unary()
    while (['*', '/', '%'].includes(tokens[i])) {
      const op = tokens[i++]
      const right = unary()
      if ((op === '/' || op === '%') && right === 0) throw new Error('division by zero')
      n = op === '*' ? n * right : op === '/' ? n / right : n % right
    }
    return n
  }
  function expression() {
    let n = term()
    while (tokens[i] === '+' || tokens[i] === '-') {
      const op = tokens[i++]
      const right = term()
      n = op === '+' ? n + right : n - right
    }
    return n
  }
  const result = expression()
  if (i !== tokens.length || !Number.isFinite(result)) throw new Error('invalid result')
  return result
}

const questions = [
  { q: 'A convex lens has f = 15 cm and u = 30 cm. Where is the real image?', options: ['15 cm', '30 cm', '60 cm'], answer: 1, explain: 'At 2f, the image also forms at 2f.' },
  { q: 'If a pendulum length is multiplied by 4, its period is multiplied by…', options: ['2', '4', '16'], answer: 0, explain: 'T ∝ √L, so √4 = 2.' },
  { q: 'In an elastic collision, which quantities are conserved?', options: ['Momentum only', 'Kinetic energy only', 'Both momentum and kinetic energy'], answer: 2, explain: 'Both total momentum and total kinetic energy are conserved.' },
  { q: 'When light enters glass from air, it generally…', options: ['speeds up', 'slows down', 'stops'], answer: 1, explain: 'A higher refractive index means a lower light speed.' },
  { q: 'If voltage stays constant and resistance doubles, current…', options: ['doubles', 'halves', 'stays the same'], answer: 1, explain: 'Ohm’s law gives I = V/R.' },
]

export function GeneralPage() {
  return (
    <main className="shell tools-page">
      <span className="section-kicker">GENERAL LABS</span>
      <h1>Choose a hands-on experiment.</h1>
      <p className="tools-page__lead">These labs have been rebuilt to run directly in Praxis. Each one opens instantly and updates as you experiment.</p>
      <div className="grid">
        {experiments.map((e) => <a key={e.id} className="tool-card" href={`#/sim/${e.id}`}><span>{e.category} · {e.level}</span><strong>{e.title}</strong><p>{e.blurb}</p><b>Open lab →</b></a>)}
      </div>
      <a className="text-link" href="#/">Browse the 144-lab reference index →</a>
    </main>
  )
}

export function BasicMathsPage() {
  const [expression, setExpression] = useState('')
  const result = useMemo(() => {
    if (!expression.trim()) return null
    try { return Number(calculate(expression).toPrecision(10)) }
    catch { return 'Check expression (use numbers, + − × ÷ ^ and parentheses)' }
  }, [expression])

  const buttons = ['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','^','+','%','⌫']
  return (
    <main className="shell tools-page math-page">
      <span className="section-kicker">BASIC MATHS</span>
      <h1>Calculate with confidence.</h1>
      <p className="tools-page__lead">A lightweight scientific calculator for arithmetic, powers, percentages and grouped expressions. Nothing is sent to a server.</p>
      <Panel eyebrow="Calculator" title="Expression playground">
        <label className="math-input"><span>Expression</span><input value={expression} onChange={(e) => setExpression(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} placeholder="e.g. (18 + 6) ÷ 4" /></label>
        <div className="math-pad">{buttons.map((key) => <button key={key} onClick={() => setExpression((v) => key === '⌫' ? v.slice(0, -1) : v + key)}>{key}</button>)}</div>
        <div className="math-result"><span>RESULT</span><strong>{result ?? '—'}</strong></div>
        <p className="note">Supported operators: +, −, ×, ÷, %, ^ and parentheses. Use this as a scratchpad; it is not an algebraic simplifier.</p>
      </Panel>
      <a className="text-link" href="#/">Back to the lab catalogue →</a>
    </main>
  )
}

export function CuriosityGame() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const item = questions[index]
  const score = Object.entries(answers).reduce((n, [i, a]) => n + (questions[Number(i)].answer === a ? 1 : 0), 0)
  const finished = index >= questions.length

  return (
    <main className="shell tools-page game-page">
      <span className="section-kicker">CURIOSITY RUN</span>
      <h1>Five quick questions.<br /><em>One sharper scientist.</em></h1>
      <p className="tools-page__lead">A short physics sprint. Make a prediction, see why it works, and try again.</p>
      <Panel eyebrow={finished ? 'Round complete' : `Question ${index + 1} of ${questions.length}`} title={finished ? 'Your run is complete.' : item.q}>
        {finished ? (
          <div className="game-result"><Readout label="Score" value={`${score}/${questions.length}`} tone="lime" /><p>{score === questions.length ? 'Perfect run. Go put the ideas to work in a lab.' : 'Good run. Review the explanations and take another shot.'}</p><button className="btn btn--primary" onClick={() => { setAnswers({}); setIndex(0) }}>Run it again →</button></div>
        ) : (
          <div className="quiz__opts game-options">
            {item.options.map((o, n) => <button key={n} className={answers[index] === n ? (n === item.answer ? 'is-right' : 'is-wrong') : ''} disabled={answers[index] != null} onClick={() => setAnswers((v) => ({ ...v, [index]: n }))}>{o}</button>)}
            {answers[index] != null && <div className="game-explain"><b>{answers[index] === item.answer ? 'Correct.' : 'Not quite.'}</b> {item.explain}<button className="btn btn--primary" onClick={() => setIndex((n) => n + 1)}>Next →</button></div>}
          </div>
        )}
      </Panel>
      <a className="text-link" href="#/sim/optics-uprights">Practice on the 3D optics bench →</a>
    </main>
  )
}
