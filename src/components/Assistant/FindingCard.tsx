import { motion } from 'framer-motion'
import { describeToolStep, hubCardClass } from '@/constants/assistant'
import type { AssistantLiveStep } from '@/redux/assistantSlice'
import { useAppSelector } from '@/redux/hooks'
import { isProblem } from '@/redux/notificationSlice'
import type { AssistantMessage } from '@/schemas/assistantSocket'
import {
  AssistantMessageStatus,
  AssistantStepStatus,
} from '@/utils/constants/assistant'
import { AnswerEnd } from './AnswerEnd'
import { AssistantMarkdown } from './AssistantMarkdown'
import { TopicIcon } from './TopicIcon'

interface FindingCardProps {
  newsId: number
  title: string
  /** Missing until the question has been sent. */
  answer: AssistantMessage | undefined
  liveSteps: AssistantLiveStep[]
}

/** Something that stopped, and what Ask DARE found out about it. */
export const FindingCard = ({
  newsId,
  title,
  answer,
  liveSteps,
}: FindingCardProps) => {
  const news = useAppSelector((state) =>
    state.notification.notifications.find(({ id }) => id === newsId)
  )
  const isUnderWay =
    !answer || answer.status === AssistantMessageStatus.STREAMING
  const step = liveSteps
    .filter(({ status }) => status === AssistantStepStatus.RUNNING)
    .pop()

  return (
    <motion.article
      aria-label={title}
      data-testid='finding'
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18 }}
      className={hubCardClass}
    >
      <TopicIcon
        path={news?.actionUrl}
        isProblem={news && isProblem(news)}
        className='mb-3'
      />
      <h3 className='text-base leading-snug font-bold break-words'>{title}</h3>
      {answer?.content && (
        <div className='mt-1 text-sm'>
          <AssistantMarkdown content={answer.content} />
        </div>
      )}
      {isUnderWay && !answer?.content && (
        <p className='text-shimmer mt-1 w-fit text-sm'>
          {step
            ? describeToolStep(step.name, step.arguments, true)
            : 'Looking into it'}
          …
        </p>
      )}
      {answer && <AnswerEnd message={answer} isOnCard />}
    </motion.article>
  )
}
