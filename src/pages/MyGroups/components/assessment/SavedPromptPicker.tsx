import { useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getPrompts } from '@/redux/asyncThunks/prompt'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { Prompt } from '@/redux/types/prompt'

interface SavedPromptPickerProps {
  onPick: (prompt: Prompt) => void
}

/** Lets an instructor use one of their saved prompts as the assessment's prompt. */
const SavedPromptPicker = ({ onPick }: SavedPromptPickerProps) => {
  const dispatch = useAppDispatch()
  const prompts = useAppSelector((state) => state.prompt.prompts)

  useEffect(() => {
    dispatch(getPrompts())
  }, [dispatch])

  if (prompts.length === 0) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type='button' variant='outline' size='sm' className='h-8'>
          Use one of my prompts
          <ChevronDown className='ml-1.5 h-3.5 w-3.5' aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className='max-h-72 w-72 overflow-y-auto'
      >
        {prompts.map((prompt) => (
          <DropdownMenuItem key={prompt.id} onSelect={() => onPick(prompt)}>
            <span className='truncate'>{prompt.title}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default SavedPromptPicker
