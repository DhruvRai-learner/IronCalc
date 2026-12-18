import { sessionName, type Unit, type Session } from '../domain/model.ts'
import { show } from '../domain/units.ts'
import { completed } from '../domain/sets.ts'
export function workoutText(s: Session, u: Unit, md: boolean) {
  return [
    (md ? '# ' : '') + sessionName(s) + ' · ' + s.date,
    s.config.goal + ' · ' + s.config.duration + ' min',
    'Warm-up\n' + s.warmup.join('\n'),
    ...s.slots.map((x) => {
      const name = md ? '**' + x.lift.name + '**' : x.lift.name
      return (
        name +
        ' — ' +
        x.sets +
        ' × ' +
        x.target +
        ' @ RPE ' +
        x.rpe +
        ' · ' +
        x.rest +
        's rest' +
        (x.working ? ' · ' + show(x.working, u) : '') +
        (['pair', 'single'].includes(x.lift.mode)
          ? ' per hand'
          : x.lift.mode === 'body'
            ? ' added'
            : '') +
        completed(x)
          .map(
            (e) =>
              '\n- ' +
              show(e.load, u) +
              ' × ' +
              e.reps +
              (e.right ? ' / ' + e.right : '') +
              ' · RPE ' +
              e.rpe +
              (e.note ? ' · ' + e.note : ''),
          )
          .join('')
      )
    }),
  ].join('\n\n')
}
export function download(text: string, name: string, mime = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function copy(text: string, done: (msg: string) => void) {
  try {
    await navigator.clipboard.writeText(text)
    done('Copied to clipboard')
  } catch {
    done('Clipboard blocked. Use the download option.')
  }
}
