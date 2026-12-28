import { Reply } from 'lucide-react'
import { useOpenLink } from '@/hooks/useOpenLink'
import { replyStarted } from '@/redux/assistantSlice'
import { askWhatHappened } from '@/redux/asyncThunks/askDare'
import {
  markNewsAsReadThunk,
  newsOpened,
} from '@/redux/asyncThunks/notification'
import { useAppDispatch } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import type { Notification } from '@/redux/types/notification'
import { CardDeck, type DeckCard } from './CardDeck'
import { TopicIcon } from './TopicIcon'

/** What needs the user. */
export const NewsDeck = ({ waiting }: { waiting: Notification[] }) => {
  const dispatch = useAppDispatch()
  const openLink = useOpenLink()

  const stepOf = (news: Notification): DeckCard['step'] => {
    const { id, actionUrl, actionLabel } = news
    if (isProblem(news))
      return { label: 'See why', onTake: () => dispatch(askWhatHappened(id)) }
    if (!actionUrl) return undefined
    return {
      label: actionLabel,
      onTake: () => {
        dispatch(newsOpened(id))
        openLink(actionUrl)
      },
    }
  }

  const cards = waiting.map((news): DeckCard => {
    const { id, title, message } = news
    return {
      id,
      icon: <TopicIcon path={news.actionUrl} isProblem={isProblem(news)} />,
      title,
      text: isProblem(news) ? 'Want me to look into it?' : message,
      asideLabel: 'Later',
      onSetAside: () => void dispatch(markNewsAsReadThunk([id])),
      step: stepOf(news),
      extra: (
        <button
          type='button'
          aria-label={`Reply to “${title}”`}
          title='Reply'
          onClick={() => dispatch(replyStarted(id))}
          className='-my-1 flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-accent hover:text-foreground'
        >
          <Reply className='h-4 w-4' aria-hidden />
        </button>
      ),
    }
  })
  return <CardDeck cards={cards} testId='news-deck' />
}
