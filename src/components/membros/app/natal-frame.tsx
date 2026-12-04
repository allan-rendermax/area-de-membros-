const gold = '#f2b33d'
const cream = '#f7ecd8'
const star = 'M0-8 2.3-2.7 8-2.1 3.7 1.7 4.9 7.4 0 4.5-4.9 7.4-3.7 1.7-8-2.1-2.3-2.7Z'

// As posições em porcentagem acompanham o fio. As lâmpadas têm tamanho fixo.
const bulbs = [
  { x: '5%', y: 5.5, color: gold, delay: 0 },
  { x: '14%', y: 11.6, color: '#fff1cc', delay: 0.4 },
  { x: '23%', y: 15.9, color: '#3aa35c', delay: 0.9 },
  { x: '32%', y: 18.8, color: '#ff5a5f', delay: 1.3 },
  { x: '41%', y: 20.5, color: gold, delay: 0.2 },
  { x: '50%', y: 21, color: '#fff1cc', delay: 1.8 },
  { x: '59%', y: 20.5, color: '#3aa35c', delay: 0.6 },
  { x: '68%', y: 18.8, color: '#ff5a5f', delay: 1.5 },
  { x: '77%', y: 15.9, color: gold, delay: 1.1 },
  { x: '86%', y: 11.6, color: '#fff1cc', delay: 0.3 },
  { x: '95%', y: 5.5, color: '#3aa35c', delay: 1.7 },
]

export function NatalGarland() {
  return (
    <div data-natal-garland aria-hidden>
      <svg className="natal-clouds" width="100%" height="100%" viewBox="0 0 720 64" preserveAspectRatio="none" focusable="false">
        <rect y={50} width={720} height={14} fill="var(--member-fundo)" />
        <path fill="#ead6b3" d="M0 37Q26 21 54 36Q85 50 114 36Q150 18 182 37Q207 51 237 36Q268 21 298 38Q324 52 355 35Q390 18 420 37Q445 50 475 35Q510 20 539 37Q564 51 596 36Q628 19 658 36Q688 51 720 35V55Q688 63 658 55Q628 62 596 56Q564 61 539 55Q510 62 475 55Q445 62 420 55Q390 63 355 55Q324 62 298 55Q268 61 237 55Q207 62 182 55Q150 62 114 55Q85 62 54 55Q26 62 0 55Z" />
        <path className="natal-cloud-front" fill={cream} d="M0 48Q30 58 59 44Q87 29 116 44Q144 58 176 44Q206 30 235 45Q262 58 294 43Q324 29 356 46Q382 59 416 44Q445 30 477 45Q504 58 536 44Q566 29 597 45Q623 58 654 44Q685 30 720 47V56Q688 66 654 56Q624 66 597 56Q567 66 536 56Q505 66 477 56Q446 66 416 56Q386 66 356 56Q326 66 294 56Q265 66 235 56Q207 66 176 56Q146 66 116 56Q87 66 59 56Q29 66 0 56Z" />
      </svg>
      <svg className="natal-wire" width="100%" height="100%" focusable="false">
        <ellipse cx="50%" cy={-39} rx="67%" ry={60} fill="none" stroke="#3a1a12" strokeWidth={1.5} />
        {bulbs.map(({ x, y, color, delay }) => (
          <svg key={x} x={x} y={y} width={1} height={1} overflow="visible">
            <rect x={-1.8} y={-0.5} width={3.6} height={4} rx={1} fill="#3a1a12" />
            <ellipse className="natal-bulb" cy={7.2} rx={2.5} ry={4} fill="currentColor" style={{ color, animationDelay: `${delay}s` }} />
          </svg>
        ))}
        <svg x="27.5%" y={17.5} width={1} height={1} overflow="visible">
          <g className="natal-ornament">
            <path d="M0 0v12" stroke={gold} strokeWidth={0.8} />
            <path d={star} transform="translate(0 18)" fill={gold} stroke="#fff1cc" strokeWidth={0.65} />
          </g>
        </svg>
        <svg x="54.5%" y={20.9} width={1} height={1} overflow="visible">
          <g className="natal-ornament" style={{ animationDelay: '-1.4s' }}>
            <path d="M0 0v11" stroke={gold} strokeWidth={0.8} />
            <circle cy={23} r={2} fill={gold} />
            <path d="M-7 22c2-2 2-3 2-5a5 5 0 0 1 10 0c0 2 0 3 2 5Z" fill={gold} stroke="#fff1cc" strokeWidth={0.65} strokeLinejoin="round" />
            <path d="M-5.5 20.5h11" stroke="#fff1cc" strokeWidth={0.65} />
          </g>
        </svg>
        <svg x="81.5%" y={14} width={1} height={1} overflow="visible">
          <g className="natal-ornament" style={{ animationDelay: '-2.8s' }}>
            <path d="M0 0v12" stroke={gold} strokeWidth={0.8} />
            <rect x={-2.4} y={11} width={4.8} height={4} rx={0.7} fill={gold} />
            <circle cy={20} r={6.5} fill="#c8102e" stroke="#fff1cc" strokeWidth={0.65} />
            <path d="M-6.4 19q6.4 2.7 12.8 0v2.3q-6.4 2.7-12.8 0Z" fill={cream} />
          </g>
        </svg>
      </svg>
    </div>
  )
}

export function NatalSnow() {
  const flakes = [
    { x: 3, radius: 1.5, opacity: 0.64, duration: 13, delay: -9 },
    { x: 11, radius: 1, opacity: 0.82, duration: 10, delay: -6 },
    { x: 19, radius: 2, opacity: 0.55, duration: 14, delay: -3 },
    { x: 29, radius: 1, opacity: 0.72, duration: 9, delay: -4 },
    { x: 37, radius: 1.5, opacity: 0.5, duration: 12, delay: -9 },
    { x: 44, radius: 1, opacity: 0.65, duration: 10, delay: -3 },
    { x: 53, radius: 2, opacity: 0.7, duration: 13, delay: -8 },
    { x: 61, radius: 1, opacity: 0.85, duration: 11, delay: -6 },
    { x: 70, radius: 1.5, opacity: 0.58, duration: 12, delay: -3 },
    { x: 79, radius: 1, opacity: 0.75, duration: 9, delay: -8 },
    { x: 88, radius: 2, opacity: 0.52, duration: 14, delay: -11 },
    { x: 96, radius: 1.5, opacity: 0.67, duration: 11, delay: -4 },
  ]
  return (
    <svg data-natal-snow aria-hidden focusable="false" width="100%" height="100%" fill="#fff">
      {flakes.map(({ x, radius, opacity, duration, delay }) => (
        <circle key={x} cx={`${x}%`} cy={-2} r={radius} fillOpacity={opacity} style={{ animationDuration: `${duration}s`, animationDelay: `${delay}s` }} />
      ))}
    </svg>
  )
}

function VillageHouse({ transform, color, lit = false }: { transform: string; color: string; lit?: boolean }) {
  return (
    <g className="natal-cutout" transform={transform}>
      <path d="M-15 16 0 2l15 14v23h-30Z M7 12V3h5v13Z" fill={color} />
      <path d="M-18 17 0 0l18 17" fill="none" stroke={cream} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <path className={lit ? 'natal-window' : undefined} d="M-11 20h3v4h-3z m4 0h3v4h-3z m-4 5h3v4h-3z m4 0h3v4h-3z M4 20h6v9H4Z" fill={gold} />
      <path d="M-2.5 39v-7a2.5 2.5 0 0 1 5 0v7Z" fill="#7a0f14" fillOpacity={0.45} />
    </g>
  )
}

function Pine({ transform, color = cream, topped = false }: { transform: string; color?: string; topped?: boolean }) {
  return (
    <g className="natal-cutout" transform={transform}>
      <path d="M0 0 9 15H5l9 13H9l10 13H3v6h-6v-6h-16l10-13h-5l9-13h-4Z" fill={color} />
      {topped && <path d={star} transform="translate(0 -2) scale(0.72)" fill={gold} />}
    </g>
  )
}

function Reindeer({ transform }: { transform: string }) {
  return (
    <g className="natal-cutout" transform={transform}>
      <path d="m-14-7-4-5 1 7 2 2 1 6 4 1v7h2l1-7 9-1 3 8h2L6 2l3-9 5 1 3-4-6-3-3-4-4 4-1 6-11-1Z" fill={cream} />
      <path d="M8-15 6-22l1-4m0 8-4-4m7 7v-7l3-4m-3 8 5-3" fill="none" stroke={cream} strokeWidth={1.35} strokeLinecap="round" />
    </g>
  )
}

export function NatalVillage() {
  return (
    <svg data-natal-village aria-hidden focusable="false" width="100%" height="140">
      <ellipse className="natal-hill" cx="36%" cy="131%" rx="88%" ry="79%" fill="#e3cfa8" />
      <svg width="100%" height="100%" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax meet">
        <Pine transform="translate(26 57) scale(0.87)" />
        <Pine transform="translate(153 59) scale(0.72)" />
        <Pine transform="translate(370 61) scale(0.94)" />
        <VillageHouse transform="translate(117 61) scale(0.83)" color="#aa574d" />
        <VillageHouse transform="translate(237 68) scale(0.75)" color="#ba745b" />
      </svg>
      <ellipse className="natal-hill" cx="77%" cy="128%" rx="101%" ry="61%" fill="#eedfc3" />
      <svg width="100%" height="100%" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax meet">
        <VillageHouse transform="translate(66 68) scale(1.08)" color="#9e443b" lit />
        <VillageHouse transform="translate(189 65) scale(1.2)" color="#af5545" lit />
        <VillageHouse transform="translate(274 74) scale(0.88)" color="#a84e44" />
        <Pine transform="translate(326 48) scale(1.24)" color="#2f7a45" topped />
        <Reindeer transform="translate(132 102) scale(0.79)" />
        <Reindeer transform="translate(368 109) scale(-0.79 0.79)" />
      </svg>
      <ellipse className="natal-hill" cx="26%" cy="132%" rx="114%" ry="53%" fill={cream} />
    </svg>
  )
}
