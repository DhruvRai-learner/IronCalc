import type { Conflict } from './merge.ts'
export function ConflictReview({
  conflicts,
  take,
  choose,
}: {
  conflicts: Conflict[]
  take: Set<string>
  choose: (s: Set<string>) => void
}) {
  return (
    <>
      {conflicts.map((c) => (
        <details className="conflict" key={c.key}>
          <summary>
            {c.title} ·{' '}
            {c.action === 'archive'
              ? take.has(c.key)
                ? 'Save history'
                : 'Keep device'
              : c.action === 'keepBoth'
                ? take.has(c.key)
                  ? 'Keep both'
                  : 'Skip copy'
                : c.action === 'skip'
                  ? take.has(c.key)
                    ? 'Skip'
                    : 'Keep both'
                  : take.has(c.key)
                    ? 'Use backup'
                    : 'Keep device'}
          </summary>
          <p>
            <b>This device</b> · {c.local}
          </p>
          <p>
            <b>Backup</b> · {c.incoming}
          </p>
          <label className="switch">
            {c.action === 'archive'
              ? 'Save the backup target in history only'
              : c.action === 'skip'
                ? 'Skip this incoming copy'
                : c.action === 'keepBoth'
                  ? 'Keep both servings'
                  : 'Use backup version'}
            <input
              type="checkbox"
              checked={take.has(c.key)}
              onChange={() => {
                const n = new Set(take)
                if (!n.delete(c.key)) n.add(c.key)
                choose(n)
              }}
            />
          </label>
        </details>
      ))}
    </>
  )
}
