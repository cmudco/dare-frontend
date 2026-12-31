import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ArrowUp, Reply, Square, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { draftChanged } from '@/redux/assistantDraftSlice'
import { selectAssistantLimitReached } from '@/redux/assistantSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { channelKey } from '@/redux/types/channel'

interface AssistantInputProps {
  placeholder: string
  onSubmit: (text: string) => void
  /** Given while an answer is under way: the button stops it. */
  onStop?: () => void
  /** Takes the focus on mount, and again whenever this changes. */
  focusKey?: unknown
  /** The news the message is about. */
  quote?: { title: string; onDrop: () => void }
}

/** The message box of Ask DARE. */
export const AssistantInput = ({
  placeholder,
  onSubmit,
  onStop,
  focusKey,
  quote,
}: AssistantInputProps) => {
  const dispatch = useAppDispatch()
  const channel = useAppSelector((state) => state.assistant.channel)
  const draft = useAppSelector(
    (state) => state.assistantDraft[channelKey(channel)] ?? ''
  )
  const setDraft = (text: string) => dispatch(draftChanged({ channel, text }))
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const usage = useAppSelector((state) => state.assistant.usage)
  const limitReached = useAppSelector(selectAssistantLimitReached)

  useEffect(() => {
    if (focusKey !== undefined) inputRef.current?.focus()
  }, [focusKey])

  const submit = () => {
    if (!draft.trim() || onStop || limitReached) return
    onSubmit(draft)
    setDraft('')
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <>
      <div className='flex flex-wrap items-end gap-x-2 rounded-[26px] border border-foreground/16 bg-background py-1.5 pr-1.5 pl-4.5 transition-colors focus-within:border-foreground/50'>
        {quote && (
          <div className='mb-1 flex basis-full items-center gap-2 border-b border-border py-1 pr-2 text-xs text-muted-foreground'>
            <Reply className='h-3.5 w-3.5 shrink-0' aria-hidden />
            <span className='min-w-0 flex-1 truncate font-medium text-foreground'>
              {quote.title}
            </span>
            <button
              type='button'
              aria-label='Not about this'
              onClick={quote.onDrop}
              className='rounded-full p-1 hover:bg-accent hover:text-foreground'
            >
              <X className='h-3 w-3' aria-hidden />
            </button>
          </div>
        )}
        <textarea
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          rows={1}
          maxLength={4000}
          disabled={limitReached}
          placeholder={
            limitReached ? "You've reached today's limit" : placeholder
          }
          aria-label='Ask the DARE assistant'
          className='[field-sizing:content] max-h-32 min-h-9 min-w-0 flex-1 resize-none bg-transparent py-2 text-sm text-foreground outline-hidden placeholder:text-muted-foreground'
        />
        {onStop ? (
          <Button
            type='button'
            size='icon'
            variant='secondary'
            className='h-9 w-9 shrink-0 rounded-full'
            onClick={onStop}
            aria-label='Stop answering'
          >
            <Square className='h-3 w-3' />
          </Button>
        ) : (
          <Button
            type='button'
            size='icon'
            className='h-9 w-9 shrink-0 rounded-full bg-foreground text-background hover:bg-foreground/85 disabled:opacity-25'
            onClick={submit}
            disabled={!draft.trim() || limitReached}
            aria-label='Send question'
          >
            <ArrowUp className='h-4 w-4' />
          </Button>
        )}
      </div>
      {usage && (
        <p className='mt-1.5 text-center text-[11px] text-muted-foreground'>
          {usage.usedToday}/{usage.dailyLimit} questions today
        </p>
      )}
    </>
  )
}
