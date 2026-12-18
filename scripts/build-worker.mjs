import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => (e.parentPath + '/' + e.name).replaceAll('\\', '/').replace(/^dist\//, ''))
  .filter((f) => !f.startsWith('.') && f !== 'sw.js')
  .sort()
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'))
for (const entry of Object.values(manifest))
  if (!files.includes(entry.file)) throw Error('Missing bundle ' + entry.file)
const body = await readFile('src/offline/worker.js', 'utf8')
const hash = createHash('sha256').update(body)
for (const file of files) hash.update(file).update(await readFile('dist/' + file))
const version = hash.digest('hex').slice(0, 16)
await writeFile(
  'dist/sw.js',
  'const VERSION=' + JSON.stringify(version) + ',FILES=' + JSON.stringify(files) + ';\n' + body,
)
console.log('Offline bundle', version, files.length, 'assets')
