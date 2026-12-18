import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { library } from '../src/data/exercises.ts'

const root = 'public/exercises/'
const formats = ['svg', 'png', 'gif']
test('every built-in exercise has a safe local vector and a full-size still', () => {
  assert.equal(new Set(library.map((x) => x.id)).size, library.length)
  assert.deepEqual(
    readdirSync(root).sort(),
    library.flatMap((l) => formats.map((ext) => l.id + '.' + ext)).sort(),
  )
  for (const { id, name } of library) {
    const base = root + id
    assert.match(id, /^[a-z0-9-]+$/)
    const svg = readFileSync(base + '.svg', 'utf8')
    assert.match(svg, /^<svg .*viewBox="0 0 384 288"/, id)
    assert.ok(svg.includes('<title>' + name + '</title>'), id)
    assert.doesNotMatch(svg, /NaN|Infinity|<script|href=|<foreignObject|url\(|onload=/i, id)
    const png = readFileSync(base + '.png')
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', id)
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [768, 576], id)
  }
})

// Skip each length-prefixed data block. Bytes in compressed pixels can look
// like frame markers, so counting byte patterns alone gives false positives.
function frameCount(gif: Buffer, id: string) {
  assert.equal(gif.toString('ascii', 0, 6), 'GIF89a', id)
  assert.deepEqual([gif.readUInt16LE(6), gif.readUInt16LE(8)], [384, 288], id)
  assert.ok(gif.includes(Buffer.from('NETSCAPE2.0\x03\x01\x00\x00', 'ascii')), id)
  const palette = (flags: number) => (flags & 128 ? 3 * (2 << (flags & 7)) : 0)
  let i = 13 + palette(gif[10]),
    frames = 0
  while (i < gif.length) {
    const marker = gif[i++]
    if (marker === 0x3b) return frames
    if (marker === 0x21) i++
    else {
      assert.equal(marker, 0x2c, id)
      i += 9 + palette(gif[i + 8]) + 1
      frames++
    }
    while (i < gif.length && gif[i]) i += 1 + gif[i]
    i++
  }
  throw Error('Incomplete animation for ' + id)
}
test('every demo is a distinct looping animation with at least 30 frames', () => {
  const seen = new Map<string, string>()
  for (const { id } of library) {
    const gif = readFileSync(root + id + '.gif')
    assert.ok(frameCount(gif, id) >= 30, id)
    const hash = createHash('sha256').update(gif).digest('hex')
    assert.ok(!seen.has(hash), id + ' repeats ' + seen.get(hash))
    seen.set(hash, id)
  }
})

test('Android serves the exercise folder and all three image types', () => {
  const host = readFileSync('android/MainActivity.java', 'utf8')
  const route = host.match(/path\.matches\("([^"]+)"\)/)?.[1]
  assert.ok(route)
  for (const [ext, mime] of Object.entries({ png: 'image/png', gif: 'image/gif', svg: 'image/svg+xml' })) {
    assert.ok(host.includes('path.endsWith(".' + ext + '")) return "' + mime + '"'))
    assert.ok(new RegExp('^' + route + '$').test('/exercises/bench-press.' + ext))
  }
  assert.ok(!new RegExp('^' + route + '$').test('/exercises/../other.png'))
})
