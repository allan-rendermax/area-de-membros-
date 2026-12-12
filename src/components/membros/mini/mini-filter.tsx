/** Trilho de pílulas. Com uma opção só, não há o que escolher e ele some. */
export function MiniFilter({ label, options, value, onChange }: { label: string; options: readonly string[]; value: string; onChange: (value: string) => void }) {
  if (options.length < 2) return null
  return (
    <div role="group" aria-label={label} className={`mini-trilho ${options.length > 3 ? 'mini-trilho-longo' : ''}`}>
      {options.map((option) => <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{option}</button>)}
    </div>
  )
}
