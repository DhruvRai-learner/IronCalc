import { handler } from '../server/food-lookup.mjs'

export default async function foods(req, res) {
  if (req.headers['sec-fetch-site'] === 'cross-site') {
    res.setHeader('Cache-Control', 'private, no-store')
    res.writeHead(403, { 'Content-Type': 'application/json' })
    res.end('{"foods":[]}')
    return
  }
  if (!process.env.IRONCALC_CONTACT && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    process.env.IRONCALC_CONTACT = 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
  }
  return handler(req, res)
}
