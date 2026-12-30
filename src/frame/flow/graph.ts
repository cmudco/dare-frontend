import type { FlowOptions } from './types'

const indexById = (list: { id: string }[], id: string, missing: string) => {
  const index = list.findIndex((entry) => entry.id === id)
  if (index < 0) throw new Error(`There is no ${missing}.`)
  return index
}

const checkIds = (list: { id: string }[], kind: string) =>
  list.forEach(({ id }, index) => {
    const isTaken = list.slice(0, index).some((other) => other.id === id)
    if (isTaken) throw new Error(`Two ${kind} have the id "${id}".`)
  })

/** Groups that hold boxes, and links by the place of their boxes in the list. */
export type Graph = ReturnType<typeof readGraph>

export const readGraph = ({ groups = [], nodes, links = [] }: FlowOptions) => {
  if (!nodes.length) throw new Error('A flow needs at least one box.')
  checkIds(nodes, 'boxes')
  checkIds(groups, 'groups')
  const filled = groups.filter(({ id }) => nodes.some((n) => n.group === id))
  const groupOf = nodes.map(({ id, group }) => {
    if (!groups.length && !group) return 0
    if (!group) throw new Error(`Box "${id}" has no group.`)
    return indexById(filled, group, `group "${group}" for box "${id}"`)
  })
  const edges = links.map(([from, to, label, style]) => {
    const boxAt = (id: string) =>
      indexById(nodes, id, `box "${id}" for the link from "${from}" to "${to}"`)
    return { from: boxAt(from), to: boxAt(to), label, style }
  })
  return { groups: filled, groupOf, edges }
}
