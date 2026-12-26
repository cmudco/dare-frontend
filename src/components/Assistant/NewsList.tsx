import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { SuggestionList } from '@/components/Suggestion/SuggestionList'
import { assistantIntroFor } from '@/constants/assistant'
import { askDare } from '@/redux/asyncThunks/askDare'
import { clearNewsThunk } from '@/redux/asyncThunks/notification'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectNewsList } from '@/redux/hubSelectors'
import { newsListed } from '@/redux/notificationSlice'
import { AssistantInput } from './AssistantInput'
import { NewsItem } from './NewsItem'

const PAGE_QUESTIONS = 2

/** What the sidebar opens on: what happened, and a box to ask anything else. */
export const NewsList = () => {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const { current, earlier } = useAppSelector(selectNewsList)
  const latest = current[0]?.title
  const ask = (text: string) => dispatch(askDare({ text, suggestion: null }))

  useEffect(() => {
    dispatch(newsListed())
  }, [current, dispatch])

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <p role='status' className='sr-only'>
        {latest}
      </p>
      <div className='min-h-0 flex-1 overflow-y-auto' data-testid='news-list'>
        {current.length + earlier.length === 0 && (
          <div className='px-4 py-6'>
            <p className='text-sm font-medium text-foreground'>All quiet</p>
            <p className='mt-1 text-xs leading-relaxed text-muted-foreground'>
              When a file, graph or workflow is done, stops or needs you, it
              shows up here.
            </p>
          </div>
        )}
        <ul aria-label='New' className='divide-y divide-border'>
          <AnimatePresence initial={false}>
            {current.map((news) => (
              <motion.li
                key={news.id}
                className='overflow-hidden'
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
              >
                <NewsItem news={news} />
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        {earlier.length > 0 && (
          <>
            <div className='flex items-center justify-between border-y border-border bg-muted/40 py-1 pr-2 pl-4 first:border-t-0'>
              <h3 className='text-xs font-medium text-muted-foreground'>
                Earlier
              </h3>
              <Button
                variant='ghost'
                size='sm'
                className='h-7 px-2 text-xs text-muted-foreground hover:text-foreground'
                onClick={() =>
                  dispatch(clearNewsThunk(earlier.map(({ id }) => id)))
                }
              >
                Clear
              </Button>
            </div>
            <ul aria-label='Earlier' className='divide-y divide-border'>
              {earlier.map((news) => (
                <li key={news.id}>
                  <NewsItem news={news} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <SuggestionList folded={current.length > 0} />

      <div className='border-t border-border p-3'>
        <div className='mb-2 flex flex-wrap gap-1.5'>
          {assistantIntroFor(pathname)
            .suggestions.slice(0, PAGE_QUESTIONS)
            .map((question) => (
              <Button
                key={question}
                variant='outline'
                size='sm'
                className='h-7 px-2.5 text-xs font-normal'
                onClick={() => ask(question)}
              >
                {question}
              </Button>
            ))}
        </div>
        <AssistantInput placeholder='Ask anything about DARE' onSubmit={ask} />
      </div>
    </div>
  )
}
