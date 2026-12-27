import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './import-source.mjs'

const { barGeometry, numberFormatter } = await importSource(`
  export { barGeometry } from './frame/core/bars'
  export { numberFormatter } from './frame/core/numbers'
`)

test('one drawing shows all its numbers with the same decimals', () => {
  const cases = [
    [
      [17.9, -2.9],
      ['17.9', '\u22122.9'],
    ],
    [
      [0.72, 0.46, -1.05],
      ['0.72', '0.46', '\u22121.05'],
    ],
    [
      [77, 68.2],
      ['77.0', '68.2'],
    ],
    [
      [12.55, 4.49],
      ['12.6', '4.5'],
    ],
    [
      [0.0214, 0.5],
      ['0.021', '0.500'],
    ],
    [
      [1234567, 12],
      ['1,234,567', '12'],
    ],
    [
      [3.001, 2],
      ['3', '2'],
    ],
  ]
  for (const [values, texts] of cases) {
    assert.deepEqual(values.map(numberFormatter(values)), texts)
  }
})

test('a number that rounds to zero has no minus sign', () => {
  const values = [-0.0001, -0.04, -0, 20.5]
  assert.deepEqual(values.map(numberFormatter(values)), [
    '0.0',
    '0.0',
    '0.0',
    '20.5',
  ])
})

test('a short unit sits on the number, a longer one after a space', () => {
  assert.equal(numberFormatter([72], '°')(72), '72°')
  assert.equal(numberFormatter([-5], '%')(-5), '\u22125%')
  assert.equal(numberFormatter([12.5], 'million')(12.5), '12.5 million')
})

test('positive bars fill the track in proportion', () => {
  assert.deepEqual(barGeometry([50, 100]), [
    { start: 0, width: 50 },
    { start: 0, width: 100 },
  ])
})

test('negative bars end at a zero line inside the track', () => {
  assert.deepEqual(barGeometry([75, -25]), [
    { start: 25, width: 75 },
    { start: 0, width: 25 },
  ])
  assert.deepEqual(barGeometry([-50, -100]), [
    { start: 50, width: 50 },
    { start: 0, width: 100 },
  ])
})

test('zero has no bar', () => {
  assert.deepEqual(barGeometry([0, 0]), [
    { start: 0, width: 0 },
    { start: 0, width: 0 },
  ])
  assert.deepEqual(barGeometry([0, -100])[0], { start: 100, width: 0 })
})

test('a tiny value still shows and never leaves the track', () => {
  for (const values of [
    [0.001, 100],
    [-0.001, 100],
    [0.001, -100],
    [100, 0.001, -100],
  ]) {
    for (const { start, width } of barGeometry(values)) {
      assert.ok(width > 0.5, `${values}: ${width}`)
      assert.ok(start >= 0 && start + width <= 100, `${values}: ${start}`)
    }
  }
})

test('money has its sign in front, and cents only where they matter', () => {
  const cases = [
    [
      [2653.3, -40],
      ['$2,653', '\u2212$40'],
    ],
    [
      [3.25, 120.5],
      ['$3.25', '$120.50'],
    ],
    [
      [20, 107.00000000000001],
      ['$20', '$107'],
    ],
    [
      [160234.6, 1.2e-9],
      ['$160,235', '$0'],
    ],
    [
      [80, 0.002],
      ['$80', '$0'],
    ],
  ]
  for (const [values, texts] of cases) {
    assert.deepEqual(values.map(numberFormatter(values, '$')), texts)
  }
})

test('below a dollar, money shows its smallest amount', () => {
  const cases = [
    [
      [0.5, 0.25, 0],
      ['$0.50', '$0.25', '$0.00'],
    ],
    [
      [0.004, 0.0125],
      ['$0.0040', '$0.0125'],
    ],
    [
      [0.004, 0.002],
      ['$0.004', '$0.002'],
    ],
    [
      [0.00025, 0.3, 5e-17],
      ['$0.00025', '$0.30000', '$0.00000'],
    ],
    [
      [0.0000012, 0.0000034],
      ['$0.000001', '$0.000003'],
    ],
    [
      [0, 5e-17],
      ['$0', '$0'],
    ],
  ]
  for (const [values, texts] of cases) {
    assert.deepEqual(values.map(numberFormatter(values, '$')), texts)
  }
})

test('spaces around a unit do not count', () => {
  assert.equal(numberFormatter([77.5], ' yrs')(77.5), '77.5 yrs')
})
