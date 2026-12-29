type CharacterCountProps = {
  count: number
  minimum: number
}

export function CharacterCount({ count, minimum }: CharacterCountProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
      <span className="text-slate-500" aria-live="polite">
        {count.toLocaleString()} {count === 1 ? 'character' : 'characters'}
      </span>
      <span className="text-slate-400">Minimum {minimum} characters</span>
    </div>
  )
}
