import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUp, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { selectAssistantLimitReached } from '@/redux/assistantSlice'
import { useAppSelector } from '@/redux/hooks'

interface AssistantInputProps {
  placeholder: string
  onSubmit: (text: string) => void
  /** Given while an answer is under way: the button stops it. */
  onStop?: () => void
  /** Takes the focus on mount, and again whenever this changes. */
  focusKey?: unknown
}

/** The message box of Ask DARE. */
export const AssistantInput = ({
  placeholder,
  onSubmit,
  onStop,
  focusKey,
}: AssistantInputProps) => {
  const [draft, setDraft] = useState('')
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
      <div className='flex items-end gap-2 rounded-xl border border-border bg-background px-3 py-2 focus-within:ring-1 focus-within:ring-ring'>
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
          className='[field-sizing:content] max-h-32 min-h-[24px] flex-1 resize-none bg-transparent text-sm text-foreground outline-hidden placeholder:text-muted-foreground'
        />
        {onStop ? (
          <Button
            type='button'
            size='icon'
            variant='secondary'
            className='h-7 w-7 shrink-0 rounded-full'
            onClick={onStop}
            aria-label='Stop answering'
          >
            <Square className='h-3 w-3' />
          </Button>
        ) : (
          <Button
            type='button'
            size='icon'
            className='h-7 w-7 shrink-0 rounded-full'
            onClick={submit}
            disabled={!draft.trim() || limitReached}
            aria-label='Send question'
          >
            <ArrowUp className='h-3.5 w-3.5' />
          </Button>
        )}
      </div>
      {usage && (
        <p className='mt-1.5 text-right text-[11px] text-muted-foreground'>
          {usage.usedToday}/{usage.dailyLimit} questions today
        </p>
      )}
    </>
  )
}
