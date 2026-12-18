import { createServer } from 'node:http'

const numeric = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
const kcal = (kcal, kj) => numeric(kcal) ?? (numeric(kj) == null ? null : Math.round(kj / 4.184))
const label = (s) => (typeof s === 'string' ? s.trim().slice(0, 210) : '')
function record(id, name, values, source, barcode) {
  if (!name || !Object.values(values).some((v) => v !== null)) return null
  return { id, name, values, source, barcode, unit: 'g', basis: 100, measures: [] }
}
export function usda(r) {
  if (!Array.isArray(r.foods)) throw Error('Invalid search result')
  return r.foods
    .map((f) => {
      const nutrient = (id) => numeric(f.foodNutrients?.find((n) => n.nutrientId === id)?.value)
      return record(
        'fdc:' + f.fdcId,
        label([f.description, f.brandName].filter(Boolean).join(' · ')),
        {
          kcal: kcal(nutrient(1008) ?? nutrient(2048) ?? nutrient(2047), nutrient(1062)),
          protein: nutrient(1003),
          carbs: nutrient(1005),
          fat: nutrient(1004),
        },
        'USDA · ' + f.fdcId,
      )
    })
    .filter(Boolean)
}
export function product(r, code) {
  if (r.status === 0) return []
  const p = r.product
  if (!p || String(p.code ?? r.code).replace(/^0+/, '') !== code.replace(/^0+/, ''))
    throw Error('Product mismatch')
  const n = p.nutriments ?? {}
  const f = record(
    'off:' + code,
    label([p.product_name, p.brands].filter(Boolean).join(' · ')),
    {
      kcal: kcal(n['energy-kcal_100g'], n['energy-kj_100g'] ?? n.energy_100g),
      protein: numeric(n.proteins_100g),
      carbs: numeric(n.carbohydrates_100g),
      fat: numeric(n.fat_100g),
    },
    'Open Food Facts · ODbL',
    code,
  )
  if (!f) return []
  if (/ml|cl|litre|\d\s*l\b/i.test([p.serving_size, p.quantity, p.nutrition_data_per].join(' ')))
    f.unit = 'ml'
  const portion = label(p.serving_size).match(/^(\d+(?:\.\d+)?)\s*(g|ml)\b/i)
  if (portion && Number(portion[1]) > 0 && portion[2].toLowerCase() === f.unit)
    f.measures.push({ name: 'label serving', amount: Number(portion[1]) })
  return [f]
}
export async function lookup(params, request = fetch) {
  const code = params.get('code'),
    q = params.get('q')?.trim()
  if (
    (code !== null && params.has('q')) ||
    (code !== null ? !/^(?:\d{8}|\d{12,14})$/.test(code) : !q || q.length < 2 || q.length > 100)
  )
    return [400, []]
  const url = code
    ? new URL('https://world.openfoodfacts.org/api/v2/product/' + code + '.json')
    : new URL('https://api.nal.usda.gov/fdc/v1/foods/search')
  url.search = code
    ? new URLSearchParams({
        fields: 'code,product_name,brands,nutriments,serving_size,quantity,nutrition_data_per',
      })
    : new URLSearchParams({
        api_key: process.env.FDC_API_KEY || 'DEMO_KEY',
        query: q,
        pageSize: '18',
      })
  try {
    const r = await request(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent':
          'IronCalc/2.0 (' + (process.env.IRONCALC_CONTACT || 'local training diary') + ')',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(6500),
    })
    if (code && r.status === 404) return [200, []]
    if (!r.ok) return [r.status === 429 ? 429 : 502, []]
    const data = await r.json()
    return [200, code ? product(data, code) : usda(data)]
  } catch {
    return [502, []]
  }
}
let windowStart = Date.now(),
  calls = 0
export async function handler(req, res, next) {
  const url = new URL(req.url, 'http://localhost')
  if (!url.pathname.endsWith('/api/foods')) return next ? next() : (res.writeHead(404), res.end())
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json')
  if (Date.now() - windowStart > 60000) {
    calls = 0
    windowStart = Date.now()
  }
  const [status, foods] =
    req.method !== 'GET' ? [405, []] : ++calls > 30 ? [429, []] : await lookup(url.searchParams)
  res.writeHead(status)
  res.end(JSON.stringify({ foods }))
}
if (import.meta.main)
  createServer((req, res) => handler(req, res)).listen(
    Number(process.env.PORT || 4174),
    '127.0.0.1',
    () => console.log('IronCalc food lookup ready'),
  )
