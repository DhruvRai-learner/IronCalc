import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isCode, findOnline } from '../src/nutrition/lookup.ts'
test('leading zeros are preserved and a mismatched code is rejected', async () => {
  assert.ok(isCode('0123456789012'))
  assert.ok(!isCode('123'))
  const orig = globalThis.fetch
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { baseURI: 'https://example.test/app/' },
  })
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(String(url), 'https://example.test/app/api/foods?code=0123456789012')
      assert.equal(options?.cache, 'no-store')
      return Response.json({
        foods: [
          {
            id: 'x',
            name: 'A',
            barcode: '1123456789012',
            basis: 100,
            unit: 'g',
            measures: [],
            source: 'Label',
            values: { kcal: 100, protein: 0, carbs: null, fat: 0 },
          },
        ],
      })
    }
    await assert.rejects(findOnline('0123456789012', new AbortController().signal), /verify/)
  } finally {
    Reflect.deleteProperty(globalThis, 'document')
    globalThis.fetch = orig
  }
})
