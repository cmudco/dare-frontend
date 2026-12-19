import React, { useState } from 'react'
import { Search, Settings } from 'lucide-react'
import ModelContextSettings from '@/components/Conversation/ModelContextSettings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

interface PickerSearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder: string
}

const PickerSearchBar: React.FC<PickerSearchBarProps> = ({
  value,
  onChange,
  placeholder,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false)

  return (
    <div className='relative'>
      <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className='pr-10 pl-9'
      />
      <Popover open={settingsOpen} onOpenChange={setSettingsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant='ghost'
            className='absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 p-0 hover:bg-accent'
          >
            <Settings className='h-4 w-4 text-muted-foreground transition-colors hover:text-foreground' />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align='start'
          side='right'
          sideOffset={12}
          collisionPadding={20}
          className='mb-6 w-[24rem] max-w-[90vw] border border-border bg-popover p-4'
        >
          <ModelContextSettings onClose={() => setSettingsOpen(false)} />
        </PopoverContent>
      </Popover>
    </div>
  )
}

export default PickerSearchBar
