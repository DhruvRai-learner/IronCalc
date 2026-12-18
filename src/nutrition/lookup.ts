import { validFood } from '../backup/nutrition.ts'
import type { Food } from './model.ts'
export const isCode = (q: string) => /^(?:\d{8}|\d{12,14})$/.test(q)
export async function findOnline(query: string, signal: AbortSignal) {
  const code = isCode(query)
  const url = new URL('api/foods', document.baseURI)
  url.searchParams.set(code ? 'code' : 'q', query)
  const r = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8500)]),
    credentials: 'omit',
    cache: 'no-store',
    referrerPolicy: 'no-referrer',
  })
  if (r.status === 429) throw Error('Lookup limit reached. Try later or enter the label.')
  if (!r.ok || !r.headers.get('content-type')?.includes('application/json'))
    throw Error('Lookup unavailable. Use the local list or enter the label.')
  const data = await r.json()
  if (
    !Array.isArray(data.foods) ||
    !data.foods.every((f: Food) => validFood(f) && (!code || f.barcode === query))
  )
    throw Error('Could not verify this result. Check the label.')
  return data.foods as Food[]
}
