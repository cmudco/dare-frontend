import { useState } from 'react'
import { History } from 'lucide-react'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { showChannel } from '@/redux/asyncThunks/askDare'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { ChannelKind, channelKey, type Channel } from '@/redux/types/channel'
import { formatRelativeDate } from '@/utils/dateUtils'

/** All past chats and projects, for the ones the rail has no room for. */
export const ChannelMenu = () => {
  const dispatch = useAppDispatch()
  const [isOpen, setIsOpen] = useState(false)
  const projects = useAppSelector((state) => state.project.projects)
  const chats = useAppSelector((state) => state.assistant.chats).filter(
    ({ projectId }) => projectId === null
  )
  const current = channelKey(useAppSelector((state) => state.assistant.channel))

  const row = (channel: Channel, label: string, detail: React.ReactNode) => (
    <li key={channelKey(channel)}>
      <button
        type='button'
        aria-current={channelKey(channel) === current}
        onClick={() => {
          setIsOpen(false)
          void dispatch(showChannel(channel))
        }}
        className={cn(
          'flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent',
          channelKey(channel) === current && 'bg-accent'
        )}
      >
        <span className='min-w-0 flex-1 truncate'>{label}</span>
        <span className='shrink-0 text-[11px] text-muted-foreground'>
          {detail}
        </span>
      </button>
    </li>
  )

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label='Earlier chats and projects'
          title='Earlier chats and projects'
          className='flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
        >
          <History className='h-4.5 w-4.5' aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align='end'
        className='max-h-[60vh] w-80 overflow-y-auto rounded-2xl p-1.5'
      >
        <Section title='Chats'>
          {chats.length === 0 ? (
            <li className='px-2 py-2 text-xs text-muted-foreground'>
              No chats yet.
            </li>
          ) : (
            chats.map(({ id, title, lastMessageAt }) =>
              row(
                { kind: ChannelKind.CHAT, id },
                title ?? 'Untitled chat',
                formatRelativeDate(lastMessageAt)
              )
            )
          )}
        </Section>
        {projects.length > 0 && (
          <Section title='Projects'>
            {projects.map(({ id, name, icon }) =>
              row(
                { kind: ChannelKind.PROJECT, id },
                name,
                <ProjectIcon icon={icon} />
              )
            )}
          </Section>
        )}
      </PopoverContent>
    </Popover>
  )
}

const Section = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <>
    <h3 className='px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground'>
      {title}
    </h3>
    <ul>{children}</ul>
  </>
)
