import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { openChannel } from './asyncThunks/assistant'
import { ChannelKind, channelKey, type Channel } from './types/channel'

/** What the user has typed to Ask DARE and not sent yet, by channel. A slice of its
 * own, so that typing renders the message box alone. */
const assistantDraftSlice = createSlice({
  name: 'assistantDraft',
  initialState: {} as Record<string, string | undefined>,
  reducers: {
    draftChanged(
      state,
      { payload }: PayloadAction<{ channel: Channel; text: string }>
    ) {
      state[channelKey(payload.channel)] = payload.text
    },
  },
  extraReducers: (builder) => {
    // A new chat gets its id while the user is typing.
    builder.addCase(openChannel.fulfilled, (state, { meta, payload }) => {
      if (meta.arg.kind !== ChannelKind.CHAT || meta.arg.id !== null) return
      const typed = channelKey(meta.arg)
      state[channelKey({ ...meta.arg, id: payload.id })] = state[typed]
      delete state[typed]
    })
  },
})

export const { draftChanged } = assistantDraftSlice.actions
export default assistantDraftSlice.reducer
