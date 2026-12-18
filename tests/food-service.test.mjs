import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lookup, product, usda } from '../server/food-lookup.mjs'
test('USDA preserves zeros and missing macronutrients', () => {
  const [f] = usda({
    foods: [
      {
        fdcId: 1,
        description: 'A',
        foodNutrients: [
          { nutrientId: 1003, value: 12 },
          { nutrientId: 1004, value: 0 },
          { nutrientId: 1008, value: 160 },
        ],
      },
    ],
  })
  assert.deepEqual(f.values, { kcal: 160, protein: 12, carbs: null, fat: 0 })
})
test('barcode basis, servings, mismatched product and unknown products', () => {
  const r = {
    product: {
      code: '12345678',
      product_name: 'Milk',
      serving_size: '240 ml',
      nutriments: { 'energy-kj_100g': 418.4, proteins_100g: 4 },
    },
  }
  const [f] = product(r, '12345678')
  assert.equal(f.values.kcal, 100)
  assert.equal(f.unit, 'ml')
  assert.equal(f.measures[0].amount, 240)
  assert.throws(() => product(r, '99999999'))
  assert.deepEqual(product({ status: 0 }, '12345678'), [])
})
test('outages, 429, timeout, malformed body and a submitted term use distinct paths', async () => {
  const params = new URLSearchParams({ q: 'tofu' })
  for (const [status, response] of [
    [429, new Response('busy', { status: 429 })],
    [502, new Response('<html>')],
    [502, new Response('bad', { status: 500 })],
  ])
    assert.equal((await lookup(params, async () => response))[0], status)
  assert.equal(
    (
      await lookup(params, async () => {
        throw Error('timeout')
      })
    )[0],
    502,
  )
  assert.equal((await lookup(new URLSearchParams({ code: 'bad' })))[0], 400)
  let link
  const result = await lookup(new URLSearchParams({ q: 'tofu', diet: 'private' }), async (url) => {
    link = url
    return Response.json({ foods: [] })
  })
  assert.equal(link.searchParams.has('diet'), false)
  assert.deepEqual(result, [200, []])
})
