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

interface SavedPromptPickerProps {
  /** Receives the text of the prompt the instructor picked. */
  onPick: (content: string) => void
}

/**
 * Lets an instructor start the assessment prompt from one of their own. The
 * assessment keeps a copy of the text, not a link to the saved prompt.
 */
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
          <DropdownMenuItem
            key={prompt.id}
            onSelect={() => onPick(prompt.content)}
          >
            <span className='truncate'>{prompt.title}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default SavedPromptPicker
