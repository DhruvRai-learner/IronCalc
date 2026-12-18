import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const fonts = ['fonts/Inter.woff2', 'fonts/GeistMono-600.woff2']
const offlineFiles = [...fonts, 'assets/Nutrition.js', 'assets/foods.json']

test('the UI and readout fonts are bundled locally with their licenses', () => {
  const css = readFileSync('src/styles.css', 'utf8')
  for (const path of fonts) {
    assert.ok(css.includes('/' + path))
    assert.equal(readFileSync('public/' + path).toString('ascii', 0, 4), 'wOF2')
  }
  for (const license of ['OFL.txt', 'GeistMono-OFL.txt']) {
    assert.match(readFileSync('public/fonts/' + license, 'utf8'), /SIL OPEN FONT LICENSE/)
  }
})

test('install caches all assets and isolates unrelated origins and caches', async () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  for (const icon of manifest.icons) assert.ok(existsSync('public/' + icon.src))
  const handlers: Record<string, (e: any) => void> = {}
  const scope = 'https://example.test/app/',
    saved: string[] = [],
    removed: string[] = []
  const cache = {
    addAll: (rs: Request[]) => rs.forEach((r) => saved.push(r.url)),
    match: (url: string) => (saved.includes(url) ? url : undefined),
  }
  const self = {
    registration: { scope },
    clients: { claim() {} },
    addEventListener: (k: string, v: (e: any) => void) => (handlers[k] = v),
  }
  runInNewContext(readFileSync('src/offline/worker.js', 'utf8'), {
    VERSION: '1',
    FILES: ['index.html', 'main.js', ...offlineFiles],
    self,
    URL,
    Request,
    caches: {
      open: async () => cache,
      keys: async () => ['other', 'ironcalc:' + scope + ':0'],
      delete: async (k: string) => removed.push(k),
    },
  })
  let work: Promise<unknown> = Promise.resolve()
  const waitUntil = (v: Promise<unknown>) => (work = v)
  handlers.install({ waitUntil })
  await work
  assert.deepEqual(saved, [
    scope + 'index.html',
    scope + 'main.js',
    ...offlineFiles.map((f) => scope + f),
  ])
  handlers.activate({ waitUntil })
  await work
  assert.deepEqual(removed, ['ironcalc:' + scope + ':0'])
  handlers.fetch({
    request: { method: 'GET', mode: 'navigate', url: scope },
    respondWith: waitUntil,
  })
  assert.equal(await work, scope + 'index.html')
  handlers.fetch({
    request: new Request(scope + 'api/foods?code=12345678'),
    respondWith: () => assert.fail('Private lookup must bypass the offline cache'),
  })
  for (const file of offlineFiles) {
    const url = scope + file
    handlers.fetch({ request: new Request(url), respondWith: waitUntil })
    assert.equal(await work, url)
  }
})
