export function Panel({ title, eyebrow, children, className = '' }) {
  return (
    <section className={`panel ${className}`}>
      {(title || eyebrow) && (
        <header className="panel__head">
          {eyebrow && <span className="panel__eyebrow">{eyebrow}</span>}
          {title && <h3 className="panel__title">{title}</h3>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Slider({ label, value, min, max, step = 1, unit = '', onChange, hint, digits = 0 }) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <label className="ctl">
      <span className="ctl__row">
        <span className="ctl__label">{label}</span>
        <span className="ctl__value">
          {Number(value).toFixed(digits)}<span className="ctl__unit">{unit}</span>
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--fill': `${pct}%` }}
      />
      {hint && <span className="ctl__hint">{hint}</span>}
    </label>
  )
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <div className="ctl">
      {label && <span className="ctl__label">{label}</span>}
      <div className="segmented" role="group" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={value === o.value ? 'is-active' : ''}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Toggle({ label, checked, onChange }) {
  return (
    <button type="button" className={`toggle ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="toggle__track"><span className="toggle__thumb" /></span>
      <span className="toggle__label">{label}</span>
    </button>
  )
}

export function Readout({ label, value, unit = '', tone = '', sub }) {
  return (
    <div className={`readout ${tone ? `readout--${tone}` : ''}`}>
      <span className="readout__label">{label}</span>
      <strong className="readout__value">
        {value}<span>{unit}</span>
      </strong>
      {sub && <span className="readout__sub">{sub}</span>}
    </div>
  )
}

export function ActionButton({ children, onClick, variant = 'primary', disabled = false }) {
  return (
    <button type="button" className={`btn btn--${variant}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export function Note({ children }) {
  return <p className="note">{children}</p>
}
