const shapes = {
  lens: (
    <>
      <path d="M18 70H222" className="art-line" />
      <ellipse cx="120" cy="70" rx="9" ry="36" className="art-accent-fill" />
      <path d="M52 70V34M52 34l-10 12M52 34l10 12" className="art-ink" />
      <path d="M52 34H120L188 96M52 34L120 70L188 96" className="art-ray" />
      <path d="M188 70V96M188 96l-10-12M188 96l10-12" className="art-accent" />
    </>
  ),
  rail: (
    <>
      <path d="M18 108L222 84L222 94L18 118Z" className="art-line" />
      <path d="M54 104V44M54 44l-7 10M54 44l7 10" className="art-ink" />
      <path d="M120 98V40" className="art-line" />
      <ellipse cx="120" cy="56" rx="7" ry="16" className="art-accent-fill" />
      <path d="M184 92V44h34v48" className="art-ink" />
      <path d="M188 92V80M196 92V74M204 92V80" className="art-accent" />
    </>
  ),
  pendulum: (
    <>
      <path d="M120 18v78" className="art-line" />
      <circle cx="120" cy="18" r="4" className="art-accent-fill" />
      <circle cx="164" cy="88" r="13" className="art-accent-fill" />
      <path d="M164 88a44 44 0 0 1-88 0" className="art-ray" strokeDasharray="4 5" />
      <path d="M120 96h108" className="art-line" />
    </>
  ),
  projectile: (
    <>
      <path d="M18 110H222" className="art-line" />
      <path d="M36 100C80 -6 168 -6 204 100" className="art-ray" strokeDasharray="5 6" />
      <circle cx="120" cy="26" r="7" className="art-accent-fill" />
      <path d="M36 100l16-8" className="art-ink" />
    </>
  ),
  collision: (
    <>
      <path d="M18 108H222" className="art-line" />
      <rect x="38" y="72" width="52" height="36" rx="3" className="art-accent-fill" />
      <rect x="146" y="72" width="52" height="36" rx="3" className="art-line" />
      <path d="M94 90h40M128 82l8 8-8 8" className="art-accent" />
    </>
  ),
  circuit: (
    <>
      <path d="M42 40h156v70H42z" className="art-line" />
      <path d="M42 62h-0.1M42 88h20M58 80v16" className="art-accent" />
      <path d="M150 40v22M136 62h28M136 76h28M150 76v34" className="art-accent" />
      <circle cx="92" cy="40" r="6" className="art-accent-fill" />
    </>
  ),
  refraction: (
    <>
      <path d="M18 76H222" className="art-line" />
      <path d="M120 20V132" className="art-ray" strokeDasharray="4 5" />
      <path d="M44 20L120 76" className="art-accent" />
      <path d="M120 76L196 40" className="art-ink" />
    </>
  ),
  waves: (
    <>
      <path d="M18 70H104M136 70H222" className="art-line" />
      <path d="M120 18v30M120 92v30" className="art-line" />
      <path d="M120 48q-20 22 0 44q20 22 0 44M120 48q20 22 0 44q-20 22 0 44" className="art-ray" />
      <path d="M150 30v80M166 24v92M182 32v76M198 42v56" className="art-accent" />
    </>
  ),
}

export default function CardArt({ type }) {
  return (
    <svg className="card-art" viewBox="0 0 240 140" role="presentation" preserveAspectRatio="xMidYMid meet">
      {shapes[type] || shapes.lens}
    </svg>
  )
}
