import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './import-source.mjs'

const { linesOption, paint, ticksAround } = await importSource(`
  export { linesOption, ticksAround } from './frame/charts/lines'
  export { paint } from './frame/charts/paint'
`)

const COLORS = { strong: 'red', muted: 'gray', mutedBar: 'silver' }

test('color words become colors, also when a function returns them', () => {
  const { series, visualMap } = paint(
    {
      visualMap: { inRange: { color: ['muted', 'strong', '#123456'] } },
      series: {
        type: 'custom',
        itemStyle: { color: (value) => (value > 0 ? 'strong' : 'muted') },
        renderItem: () => ({ style: { fill: 'strong', text: 'strong' } }),
      },
    },
    COLORS
  )
  const [{ itemStyle, renderItem }] = series
  assert.deepEqual(visualMap.inRange.color, ['gray', 'red', '#123456'])
  assert.deepEqual([1, -1].map(itemStyle.color), ['red', 'gray'])
  assert.deepEqual(renderItem().style, { fill: 'red', text: 'strong' })
})

test('color words stay as they are in names, texts and data', () => {
  const option = {
    dataset: { source: [{ color: 'strong', votes: 3 }] },
    xAxis: { type: 'category', data: ['strong', 'muted'] },
    series: [
      {
        name: 'strong',
        data: [{ name: 'muted', value: 'strong' }],
        label: { formatter: 'strong' },
        lineStyle: { color: 'source' },
      },
    ],
  }
  assert.deepEqual(paint(option, COLORS), option)
})

test('quiet bars are a lighter gray than text', () => {
  const quiet = { color: 'muted' }
  const point = { value: 1, label: quiet }
  const bar = { type: 'bar', itemStyle: quiet, label: quiet, data: [point] }
  const { series } = paint({ series: [bar] }, COLORS)
  assert.equal(series[0].itemStyle.color, 'silver')
  assert.equal(series[0].label.color, 'gray')
  assert.equal(series[0].data[0].label.color, 'gray')
})

test('a palette gives bars their gray only where all series are bars', () => {
  const colorsFor = (...types) =>
    paint(
      { color: ['muted', 'strong'], series: types.map((type) => ({ type })) },
      COLORS
    )
  assert.deepEqual(colorsFor('bar', 'bar').color, ['silver', 'red'])
  assert.deepEqual(colorsFor('bar', 'line').color, ['gray', 'red'])
  assert.deepEqual(colorsFor('bar', 'line').series, [
    { type: 'bar' },
    { type: 'line' },
  ])
})

test('a legend shows the color that all points of a series have', () => {
  const point = (color) => ({ value: 1, itemStyle: { color } })
  const colorOf = (data) =>
    paint({ series: { type: 'scatter', data } }, COLORS).series[0].color
  assert.deepEqual(colorOf([point('strong'), point('muted')]), ['red'])
  assert.equal(colorOf([point('strong'), 2]), undefined)
})

test('a scale has round numbers around its values', () => {
  assert.deepEqual(
    ticksAround(-59.2, 141, String),
    [-100, -50, 0, 50, 100, 150]
  )
  assert.deepEqual(ticksAround(0, 0.55, String), [0, 0.2, 0.4, 0.6])
  assert.deepEqual(ticksAround(0, 0, String), [0, 1])
})

test('no two numbers of a scale read the same', () => {
  const thousands = (value) => `${Math.round(value / 1000)}k`
  assert.deepEqual(ticksAround(0, 1900, thousands), [0, 1000, 2000])
  assert.equal(ticksAround(0, 1900, () => 'many').length, 2)
})

const scaleOf = (values, unit) => {
  const x = values.map((_, index) => index)
  return linesOption({ x, unit, series: [['Parks', values]] }, 760).yAxis
}

test('lines start at zero unless that would press them flat', () => {
  assert.equal(scaleOf([68.2, 78.7]).min, 65)
  assert.equal(scaleOf([20644, 71722]).min, 0)
  assert.equal(scaleOf([-5, 40]).min, -10)
  assert.equal(scaleOf([5, 5]).min, 0)
})

test('a scale is never finer than the numbers on it', () => {
  assert.equal(scaleOf([1, 3]).interval, 1)
  assert.equal(scaleOf([100.2, 101.9]).interval, 0.5)
  assert.equal(scaleOf([1000.2, 1001.9], '$').interval, 1)
})

test('a scale repeats a sign but not a word', () => {
  const tick = (unit) => scaleOf([0, 50], unit).axisLabel.formatter(50)
  assert.equal(tick('%'), '50%')
  assert.equal(tick('$'), '$50')
  assert.equal(tick(' yrs'), '50')
})

const pointsOf = (x, values) => {
  const { xAxis, series } = linesOption({ x, series: [['Rent', values]] }, 760)
  return [xAxis.type, series[0].data, series[0].endLabel.formatter()]
}

test('numbers along the bottom keep their distances, names do not', () => {
  assert.deepEqual(pointsOf(['2015', '2016', '2024'], [900, 950, 1290]), [
    'value',
    [
      [2015, 900],
      [2016, 950],
      [2024, 1290],
    ],
    'Rent  1,290',
  ])
  assert.deepEqual(pointsOf(['Jan', '', 'Jan'], [900, 950, 1290]), [
    'category',
    [
      [0, 900],
      [1, 950],
      [2, 1290],
    ],
    'Rent  1,290',
  ])
  for (const blank of ['', ' ', null, undefined]) {
    assert.equal(pointsOf(['2019', blank, '2021'], [1, 2, 3])[0], 'category')
  }
})

test('names stand above when a line ends before the others', () => {
  const x = [2019, 2020, 2021]
  const legendFor = (values) => {
    const series = [
      ['Rent', [1, 2, 3]],
      ['Wages', values],
    ]
    return linesOption({ x, series }, 760).legend
  }
  assert.equal(legendFor([5, null, 7]), undefined)
  assert.equal(legendFor([5, 7, null]).data[0].name, 'Wages')
})

test('few places have a name and a dot each, and no other place has', () => {
  const lookOf = (length) => {
    const x = Array.from({ length }, (_, index) => 2000 + index * 3)
    const { xAxis, series } = linesOption({ x, series: [['Rent', x]] }, 760)
    return [xAxis.axisLabel.customValues, series[0].showSymbol]
  }
  assert.deepEqual(lookOf(2), [[2000, 2003], true])
  assert.deepEqual(lookOf(12), [undefined, true])
  assert.deepEqual(lookOf(13), [undefined, false])
})

test('what is no number is a gap', () => {
  for (const gap of [null, undefined, NaN, Infinity, '', 'n/a']) {
    const [, points] = pointsOf([2019, 2020, 2021], [1, gap, 3])
    assert.deepEqual(points, [
      [2019, 1],
      [2021, 3],
    ])
  }
})

test('the last value is the last along the bottom, in any order', () => {
  const [, points, text] = pointsOf([2024, 2023, 2021], [1290, 1200, 900])
  assert.equal(text, 'Rent  1,290')
  assert.deepEqual(
    points.map(([year]) => year),
    [2021, 2023, 2024]
  )
})
