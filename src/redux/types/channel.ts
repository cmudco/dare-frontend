export enum ChannelKind {
  TODAY = 'today',
  PROJECT = 'project',
  CHAT = 'chat',
}

/** A conversation with Ask DARE: Today, where all news arrives, a project's own, or a
 * chat the user started. A new chat has no id until the server has made it. */
export type Channel =
  | { kind: ChannelKind.TODAY }
  | { kind: ChannelKind.PROJECT; id: number }
  | { kind: ChannelKind.CHAT; id: number | null }

export const TODAY: Channel = { kind: ChannelKind.TODAY }
export const NEW_CHAT: Channel = { kind: ChannelKind.CHAT, id: null }

export const channelKey = (channel: Channel) =>
  channel.kind === ChannelKind.TODAY
    ? channel.kind
    : `${channel.kind}-${channel.id ?? 'new'}`
