import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importSource } from './import-source.mjs'

const { layOut, readGraph, roundedPath } = await importSource(`
  export { roundedPath } from './frame/flow/drawing'
  export { readGraph } from './frame/flow/graph'
  export { layOut } from './frame/flow/layout'
`)

/** A flow whose boxes are named by their ids: { group: [ids] }. */
const flowOf = (idsByGroup, links) => ({
  groups: Object.keys(idsByGroup).map((id) => ({ id, title: id })),
  nodes: Object.entries(idsByGroup).flatMap(([group, ids]) =>
    ids.map((id) => ({ id, title: id, group }))
  ),
  links,
})
const chainOf = (length) => {
  const ids = Array.from({ length }, (_, index) => `step ${index}`)
  return {
    nodes: ids.map((id) => ({ id, title: id })),
    links: ids.slice(1).map((id, index) => [ids[index], id]),
  }
}

/** Lays a flow out as if every box needs 120 to 160px and every label 50px. */
const layOutAt = (room, flow) =>
  layOut(readGraph(flow), {
    room,
    boxesAt: (mostWidth) => {
      const width = Math.min(160, Math.max(120, mostWidth))
      return flow.nodes.map(() => ({ width, height: 50 }))
    },
    labels: (flow.links ?? []).map(() => ({ width: 50, height: 16 })),
  })

const isLeftOf = (a, b) => a.x + a.width < b.x
const isAbove = (a, b) => a.y + a.height < b.y
const middleOf = ({ x, width }) => x + width / 2
const isInside = (a, b) =>
  a.x >= b.x &&
  a.y >= b.y &&
  a.x + a.width <= b.x + b.width &&
  a.y + a.height <= b.y + b.height
const isOnEdge = ({ x, y }, box) =>
  Math.abs(Math.abs(x - middleOf(box)) - box.width / 2) < 1 ||
  Math.abs(Math.abs(y - box.y - box.height / 2) - box.height / 2) < 1

test('every box lies in the band of its group, linked or not', async () => {
  const flow = flowOf(
    { student: ['web', 'kiosk'], services: ['api', 'jobs'], data: ['db'] },
    [
      ['web', 'api', 'calls'],
      ['web', 'db', 'reads'],
      ['jobs', 'jobs', 'again'],
      ['db', 'db', 'cleans up'],
    ]
  )
  const { boxes, bands, routes, labels, height } = await layOutAt(900, flow)
  const [student, services, data] = bands
  const own = [student, student, services, services, data]
  boxes.forEach((box, index) => assert.ok(isInside(box, own[index])))
  assert.ok(isAbove(student, services) && isAbove(services, data))
  assert.ok(isInside(labels[3], data) && data.y + data.height === height)

  flow.links.forEach(([from, to], index) => {
    const boxOf = (id) => boxes[flow.nodes.findIndex((node) => node.id === id)]
    assert.ok(isOnEdge(routes[index][0], boxOf(from)), `${from} to ${to}`)
    assert.ok(isOnEdge(routes[index].at(-1), boxOf(to)), `${from} to ${to}`)
  })
})

test('a flow without groups lies flat while it fits at 80%', async () => {
  // Five boxes of 120px and four gaps of 20px are 682px with the borders.
  const cases = [
    [900, isLeftOf],
    [682 * 0.8, isLeftOf],
    [682 * 0.8 - 1, isAbove],
  ]
  for (const [width, isBefore] of cases) {
    // Nobody can ask for a direction; sources that do are drawn all the same.
    const { boxes } = await layOutAt(width, {
      ...chainOf(5),
      direction: 'down',
    })
    const areInLine = boxes.slice(1).every((box, i) => isBefore(boxes[i], box))
    assert.ok(areInLine, `${width}px`)
  }
})

test('a box that nothing leads to lies right before its goal', async () => {
  const chain = chainOf(4)
  const { boxes } = await layOutAt(900, {
    nodes: [...chain.nodes, { id: 'late', title: 'Late' }],
    links: [...chain.links, ['late', 'step 3']],
  })
  assert.equal(boxes[4].x, boxes[2].x)
})

test('a circle starts with its first box and returns to it', async () => {
  const circle = chainOf(3)
  circle.links.push(['step 2', 'step 0', 'again'])
  const { boxes, routes } = await layOutAt(900, circle)
  const [first, second, third] = boxes
  assert.ok(isLeftOf(first, second) && isLeftOf(second, third))
  assert.ok(isOnEdge(routes[2][0], third) && isOnEdge(routes[2].at(-1), first))
})

test('no two links share an end, which could show a wrong link', async () => {
  const nodes = ['a', 'b', 'x', 'y'].map((id) => ({ id, title: id }))
  const links = [
    ['a', 'x'],
    ['a', 'y'],
    ['b', 'x'],
  ]
  const { routes } = await layOutAt(900, { nodes, links })
  const ends = routes.flatMap((route) => [route[0], route.at(-1)])
  assert.equal(new Set(ends.map(({ x, y }) => `${x} ${y}`)).size, 6)
})

test('many ways through a flow take no longer', { timeout: 3000 }, async () => {
  const chain = chainOf(40)
  const shortcuts = chain.nodes.slice(2).map(({ id }, i) => [`step ${i}`, id])
  const links = [...chain.links, ...shortcuts]
  const { boxes } = await layOutAt(900, { ...chain, links })
  assert.equal(boxes.length, 40)
})

test('what a flow gets wrong is named, so that it can be corrected', () => {
  const box = { id: 'web', title: 'Web app' }
  const group = { id: 'app', title: 'Application' }
  const messages = {
    'There is no box "db" for the link from "web" to "db".': {
      nodes: [box],
      links: [['web', 'db']],
    },
    'There is no group "data" for box "web".': {
      groups: [group],
      nodes: [{ ...box, group: 'data' }],
    },
    'There is no group "app" for box "web".': {
      nodes: [{ ...box, group: 'app' }],
    },
    'Box "web" has no group.': { groups: [group], nodes: [box] },
    'Two boxes have the id "web".': { nodes: [box, box] },
    'Two groups have the id "app".': {
      groups: [group, group],
      nodes: [{ ...box, group: 'app' }],
    },
    'A flow needs at least one box.': { nodes: [] },
  }
  for (const [message, flow] of Object.entries(messages)) {
    assert.throws(() => readGraph(flow), { message })
  }
})

test('groups without boxes and flows without links are fine', async () => {
  const { bands } = await layOutAt(900, flowOf({ app: ['web'], data: [] }))
  assert.equal(bands.length, 1)
})

test('corners are round, on short lines less so', () => {
  const path = roundedPath([
    { x: 0, y: 0 },
    { x: 0, y: 20 },
    { x: 6, y: 20 },
  ])
  assert.equal(path, 'M0 0L0 12Q0 20 3 20L6 20')
})
