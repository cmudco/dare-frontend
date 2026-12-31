import { Reply } from 'lucide-react'
import { replyStarted } from '@/redux/assistantSlice'
import { markNewsAsReadThunk } from '@/redux/asyncThunks/notification'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'
import { CardDeck } from './CardDeck'
import { CornerButton } from './CornerButton'
import { TopicIcon } from './TopicIcon'
import { useNewsStep } from './useNewsStep'

/** What needs the user. */
export const NewsDeck = ({ waiting }: { waiting: Notification[] }) => {
  const dispatch = useAppDispatch()
  const stepOf = useNewsStep()

  return (
    <CardDeck
      testId='news-deck'
      cards={waiting.map((news) => ({
        id: news.id,
        icon: <TopicIcon path={news.actionUrl} isProblem={isProblem(news)} />,
        title: news.title,
        ...stepOf(news),
        asideLabel: 'Later',
        onSetAside: () => void dispatch(markNewsAsReadThunk([news.id])),
        extra: (
          <CornerButton
            label={`Reply to “${news.title}”`}
            onClick={() => dispatch(replyStarted(news.id))}
          >
            <Reply aria-hidden />
          </CornerButton>
        ),
      }))}
    />
  )
}
