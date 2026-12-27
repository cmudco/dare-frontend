import assert from 'node:assert/strict'
import { test } from 'node:test'
import { missingNames, recorded, textFlaws } from './flaws.mjs'
import { atOnce, openFrame } from './harness.mjs'

const PARKS = `['Great Smoky Mountains', 'Grand Canyon', 'Rocky Mountain', 'Zion']`
const KINDS = {
  'columns with a legend': `{
    legend: {},
    xAxis: { type: 'category', data: ${PARKS} },
    yAxis: { name: 'Million visits' },
    series: [
      { name: '2019', type: 'bar', data: [12.55, 5.97, 4.67, 4.49] },
      { name: '2024', type: 'bar', data: [12.19, 4.92, 4.15, 4.95] },
    ],
  }`,
  'bars with labels on both sides': `{
    xAxis: {},
    yAxis: { type: 'category', data: ${PARKS} },
    series: [{
      type: 'bar',
      data: [-0.36, -1.05, -0.52, 0.46],
      label: { show: true, position: 'outside', formatter: '{c} million' },
    }],
  }`,
  'two scales': `{
    legend: {},
    xAxis: { type: 'category', data: ['2022', '2023', '2024'] },
    yAxis: [{ name: 'Riders (millions)' }, { name: 'Fare ($)' }],
    series: [
      { name: 'Riders', type: 'bar', data: [36, 40, 43] },
      { name: 'Fare', type: 'line', yAxisIndex: 1, data: [2.5, 2.75, 2.75] },
    ],
  }`,
  pie: `{ series: [{ type: 'pie', radius: ['45%', '75%'], data: [
    { name: 'Property tax', value: 48 },
    { name: 'State and federal grants', value: 22 },
    { name: 'Fees and permits', value: 10 },
  ] }] }`,
  scatter: `{
    xAxis: { name: 'Median household income ($1,000)' },
    yAxis: { name: 'Voter turnout (%)' },
    series: [{
      type: 'scatter',
      data: [[52, 61, 'Pittsburgh'], [97, 76, 'Seattle'], [34, 48, 'Detroit']],
      label: { show: true, position: 'right', formatter: (p) => p.value[2] },
    }],
  }`,
  heatmap: `{
    visualMap: { max: 100, inRange: { color: ['faint', 'strong'] } },
    xAxis: { type: 'category', data: ['Monday', 'Tuesday', 'Wednesday'] },
    yAxis: { type: 'category', data: ['Morning', 'Evening'] },
    series: [{ type: 'heatmap', data: [[0, 0, 12], [1, 1, 80], [2, 0, 44]] }],
  }`,
  treemap: `{ series: [{ type: 'treemap', data: [
    { name: 'Schools', value: 60 }, { name: 'Police', value: 40 },
  ] }] }`,
  radar: `{
    legend: {},
    radar: { indicator: [
      { name: 'Affordability' }, { name: 'Transit' },
      { name: 'Parks and recreation' }, { name: 'Schools' }, { name: 'Jobs' },
    ] },
    series: [{ type: 'radar', data: [
      { name: 'Pittsburgh', value: [8, 6, 7, 7, 6] },
      { name: 'Boston', value: [3, 9, 7, 9, 9] },
    ] }],
  }`,
  boxplot: `{
    xAxis: { type: 'category', data: ['Pittsburgh', 'Cleveland'] },
    yAxis: { name: 'Commute in minutes' },
    series: [{ type: 'boxplot', data: [[8, 18, 25, 34, 58], [7, 17, 23, 31, 52]] }],
  }`,
  'names from a dataset': `{
    dataset: { source: [
      ['park', 'visits'], ['Great Smoky Mountains', 12], ['Grand Canyon', 5],
      ['Rocky Mountain', 4], ['Yellowstone National Park', 4], ['Zion', 4],
    ] },
    xAxis: { type: 'category' },
    yAxis: {},
    series: [{ type: 'bar' }],
  }`,
  'names that a formatter shortens': `{
    xAxis: {
      type: 'category',
      data: ['California', 'Pennsylvania', 'Massachusetts', 'North Carolina',
        'South Carolina', 'New Hampshire', 'Connecticut', 'Rhode Island'],
      axisLabel: { formatter: (name) => name.slice(0, 4) },
    },
    yAxis: {},
    series: [{ type: 'bar', data: [39, 13, 7, 11, 5, 1, 4, 1] }],
  }`,
  'names that a formatter numbers': `{
    xAxis: { type: 'category', data: ${PARKS},
      axisLabel: { formatter: (name, index) => index + 1 } },
    yAxis: { type: 'category', data: ['Summer', 'Winter'],
      axisLabel: { formatter: (name, index) => index + 1 } },
    series: [{ type: 'scatter', data: [[0, 0], [3, 1]] }],
  }`,
  'names that a formatter leaves out': `{
    xAxis: { type: 'category', data: ${PARKS},
      axisLabel: { formatter: (name, index) => (index % 2 ? null : name) } },
    yAxis: {},
    series: [{ type: 'bar', data: [12, 5, 4, 5] }],
  }`,
  'two grids side by side': `{
    grid: [{ left: 0, width: '46%' }, { left: '54%', width: '46%' }],
    xAxis: [0, 1].map((gridIndex) => ({ gridIndex, type: 'category', data: ${PARKS} })),
    yAxis: [{ gridIndex: 0 }, { gridIndex: 1 }],
    series: [0, 1].map((index) => ({
      type: 'bar', xAxisIndex: index, yAxisIndex: index, data: [12, 5, 4, 5],
    })),
  }`,
  'four grids in the corners': `{
    grid: [
      { left: 0, top: 24, width: '44%', height: 84 },
      { right: 0, top: 24, width: '44%', height: 84 },
      { left: 0, bottom: 24, width: '44%', height: 84 },
      { right: 0, bottom: 24, width: '44%', height: 84 },
    ],
    xAxis: [0, 1, 2, 3].map((gridIndex) => ({ gridIndex, type: 'category', data: ['2019', '2024'] })),
    yAxis: ['Zion', 'Acadia', 'Olympic', 'Glacier'].map((name, gridIndex) => ({ gridIndex, name })),
    series: [0, 1, 2, 3].map((index) => ({
      type: 'bar', xAxisIndex: index, yAxisIndex: index, data: [4, 5],
    })),
  }`,
  'a legend and a scale with steps': `{
    legend: {},
    visualMap: { pieces: [
      { min: 5, label: 'Five million or more', color: 'strong' },
      { max: 5, label: 'Fewer', color: 'muted' },
    ] },
    xAxis: {},
    yAxis: {},
    series: ['Parks in the West', 'Parks in the East'].map((name, index) => ({
      name, type: 'scatter', data: [[index, 2], [index + 1, 9]],
    })),
  }`,
  'an axis with a missing name': `{
    xAxis: { type: 'category', data: ['Zion', null] },
    yAxis: {},
    series: [{ type: 'bar', data: [4, 5] }],
  }`,
  'no axes': `{ series: [{ type: 'bar', data: [['Zion', 4], ['Acadia', 5]] }] }`,
  'a doughnut with a legend beside it': `{
    legend: { orient: 'vertical', right: 10, top: 'center' },
    series: [{ type: 'pie', radius: ['40%', '70%'], center: ['35%', '50%'], data: [
      { name: 'Property tax', value: 48 }, { name: 'State grants', value: 22 },
    ] }],
  }`,
  'half a ring': `{ series: [{
    type: 'pie', radius: ['50%', '80%'], startAngle: 180, endAngle: 360, data: [
      { name: 'Republicans', value: 53 }, { name: 'Democrats', value: 47 },
    ],
  }] }`,
  'two half rings': `{ series: ['25%', '75%'].map((x) => ({
    type: 'pie', radius: ['50%', '80%'], center: [x, '70%'],
    startAngle: 180, endAngle: 360,
    data: [{ name: 'Republicans', value: 222 }, { name: 'Democrats', value: 213 }],
  })) }`,
  'a radar with long names': `{
    radar: { indicator: [
      { name: 'Affordability of housing for families' },
      { name: 'Public transportation coverage' },
      { name: 'Parks and recreation opportunities' },
      { name: 'Quality of public schools' },
    ] },
    series: [{ type: 'radar', data: [{ value: [8, 6, 7, 7] }] }],
  }`,
  'two legends and a color scale': `{
    legend: [{ data: ['Cities'] }, { data: ['Counties'], top: 30 }],
    visualMap: { max: 10, inRange: { color: ['faint', 'strong'] } },
    xAxis: {},
    yAxis: {},
    series: [
      { name: 'Cities', type: 'scatter', data: [[1, 2], [3, 9]] },
      { name: 'Counties', type: 'scatter', data: [[2, 2], [4, 9]] },
    ],
  }`,
  'a dataset over time': `{
    dataset: { source: [
      ['day', 'cases'], ['2024-01-05', 20], ['2024-02-20', 45], ['2024-04-10', 31],
    ] },
    xAxis: { type: 'time' },
    yAxis: {},
    series: [{
      type: 'line',
      markLine: { data: [{ yAxis: 40 }], label: { formatter: 'Capacity' } },
    }],
  }`,
}

/** What stands in no axis of the option, or would break first. */
const NAMES = {
  'names from a dataset': [
    'Mountains',
    'Grand Canyon',
    'Rocky Mountain',
    'Zion',
  ],
  'names that a formatter numbers': ['1', '2', '3', '4'],
  'names that a formatter leaves out': ['Rocky Mountain'],
  'four grids in the corners': ['Zion', 'Acadia', 'Olympic', 'Glacier'],
  'a legend and a scale with steps': ['Parks in the East', 'Fewer'],
  'no axes': ['Zion', 'Acadia'],
  'a doughnut with a legend beside it': ['Property tax', 'State grants'],
  'half a ring': ['Republicans', 'Democrats'],
  'two half rings': ['Republicans', 'Democrats'],
  'a radar with long names': ['Quality of public schools'],
  'two legends and a color scale': ['Cities', 'Counties', '0', '10'],
}

test('every kind of chart keeps its texts in the picture', async () => {
  await atOnce(Object.entries(KINDS), async ([name, option]) => {
    for (const width of [760, 380]) {
      const drawing = `chart({ title: 'A', option: ${option} })`
      const source = recorded('visual', drawing)
      const { page, frame, error } = await openFrame({ source, width })
      const state = `${name}, ${width}px`
      assert.equal(error, null, state)
      assert.deepEqual(await frame.evaluate(textFlaws), [], state)
      assert.deepEqual(await frame.evaluate(missingNames), [], state)
      const texts = await frame.locator('svg text').allTextContents()
      const shown = texts.join('').replace(/\s/g, '')
      for (const word of NAMES[name] ?? []) {
        assert.ok(shown.includes(word.replace(/\s/g, '')), `${state}: ${word}`)
      }
      assert.ok(texts.length > 1, state)
      await page.close()
    }
  })
})
