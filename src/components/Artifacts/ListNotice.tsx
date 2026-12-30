import { fetchArtifacts } from '@/redux/asyncThunks/artifact'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import Notice from './Notice'

/** Says that the chat shows its texts without what was made in it. */
const ListNotice = ({ conversationId }: { conversationId: string }) => {
  const dispatch = useAppDispatch()
  const failedChatId = useAppSelector((state) => state.artifact.failedChatId)
  if (failedChatId !== conversationId) return null
  return (
    <Notice
      text='Visuals and files did not load.'
      onRetry={() => dispatch(fetchArtifacts(conversationId))}
      className='mb-2'
    />
  )
}

export default ListNotice
