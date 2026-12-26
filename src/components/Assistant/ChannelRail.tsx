import type { ReactNode } from 'react'
import { MessageCircleQuestion, MessageSquareText, Plus } from 'lucide-react'
import ProjectIcon from '@/components/Projects/ProjectIcon'
import { cn } from '@/lib/utils'
import { selectAssistant } from '@/redux/assistantSlice'
import { showChannel } from '@/redux/asyncThunks/askDare'
import { feedbackTabChanged } from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { selectUnseenByProject, selectUnseenNews } from '@/redux/hubSelectors'
import {
  ChannelKind,
  NEW_CHAT,
  TODAY,
  channelKey,
  type Channel,
} from '@/redux/types/channel'
import { HelpTab } from '@/redux/types/feedback'
import type { Project } from '@/redux/types/project'
import { ProjectIconKey } from '@/utils/constants/project'

// The rest is one click away in the history menu.
const RECENT_SHOWN = 7
const MAX_COUNT = 9

/** “What should we pack?” becomes “WS”. */
const initialsOf = (title: string | null) =>
  (title ?? '')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('') || '…'

interface TileProps {
  label: string
  channel: Channel
  count?: number
  className?: string
  children: ReactNode
}

const Tile = ({
  label,
  channel,
  count = 0,
  className,
  children,
}: TileProps) => {
  const dispatch = useAppDispatch()
  const open = useAppSelector((state) => state.assistant.channel)
  const isOpen = channelKey(open) === channelKey(channel)
  return (
    <button
      type='button'
      title={label}
      aria-label={count > 0 && !isOpen ? `${label}, ${count} new` : label}
      aria-current={isOpen}
      onClick={() => void dispatch(showChannel(channel))}
      className={cn(
        'relative flex h-10.5 w-10.5 shrink-0 press items-center justify-center rounded-2xl border border-border bg-background text-[13px] font-bold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden',
        isOpen &&
          'ring-2 ring-foreground ring-offset-2 ring-offset-sidebar focus-visible:ring-foreground',
        className
      )}
    >
      {children}
      {count > 0 && !isOpen && (
        <span className='absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-dare px-1 text-[10px] font-bold text-dare-foreground tabular-nums ring-2 ring-sidebar'>
          {count > MAX_COUNT ? `${MAX_COUNT}+` : count}
        </span>
      )}
    </button>
  )
}

/** The latest conversations with Ask DARE, one click away. A project joins them once
 * it has news or the user has asked in it. */
export const ChannelRail = () => {
  const dispatch = useAppDispatch()
  const { channel: open, chats } = useAppSelector(selectAssistant)
  const projects = useAppSelector((state) => state.project.projects)
  const unseen = useAppSelector(selectUnseenNews).length
  const unseenByProject = useAppSelector(selectUnseenByProject)

  const recent = chats.slice(0, RECENT_SHOWN)
  const isOpen = (kind: ChannelKind, id: number) =>
    open.kind === kind && 'id' in open && open.id === id
  const newProjects = projects.filter(
    ({ id }) =>
      !recent.some(({ projectId }) => projectId === id) &&
      (unseenByProject[id] > 0 || isOpen(ChannelKind.PROJECT, id))
  )
  const older = chats
    .slice(RECENT_SHOWN)
    .filter(
      ({ id, projectId }) => projectId === null && isOpen(ChannelKind.CHAT, id)
    )

  const projectTile = ({ id, name, icon }: Project) => (
    <Tile
      key={`project-${id}`}
      label={name}
      channel={{ kind: ChannelKind.PROJECT, id }}
      count={unseenByProject[id]}
      className='bg-muted'
    >
      {/* Several projects with the plain folder would look the same. */}
      {icon === ProjectIconKey.FOLDER ? (
        initialsOf(name)
      ) : (
        <ProjectIcon icon={icon} className='h-4.5 w-4.5' />
      )}
    </Tile>
  )

  return (
    <nav
      aria-label='Channels'
      className='flex w-16.5 shrink-0 flex-col items-center gap-2 border-r border-border bg-sidebar pt-4 pb-3'
    >
      <div className='flex min-h-0 w-full flex-1 [scrollbar-width:none] flex-col items-center gap-2 overflow-x-hidden overflow-y-auto py-1.5'>
        <Tile
          label='Today'
          channel={TODAY}
          count={unseen}
          className='border-0 bg-dare-gradient text-white'
        >
          <MessageCircleQuestion className='h-5 w-5' aria-hidden />
        </Tile>
        <hr className='my-0.5 w-6.5 shrink-0 border-border' />
        <Tile
          label='New chat'
          channel={NEW_CHAT}
          className='border-dashed text-muted-foreground'
        >
          <Plus className='h-4.5 w-4.5' aria-hidden />
        </Tile>
        {newProjects.map(projectTile)}
        {[...recent, ...older].map(({ id, title, projectId }) => {
          if (projectId === null)
            return (
              <Tile
                key={`chat-${id}`}
                label={title ?? 'Untitled chat'}
                channel={{ kind: ChannelKind.CHAT, id }}
              >
                {initialsOf(title)}
              </Tile>
            )
          const project = projects.find((item) => item.id === projectId)
          return project && projectTile(project)
        })}
      </div>
      <button
        type='button'
        aria-label='Feedback for the DARE team'
        title='Feedback for the DARE team'
        onClick={() => dispatch(feedbackTabChanged(HelpTab.FEEDBACK))}
        className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground'
      >
        <MessageSquareText className='h-4.5 w-4.5' aria-hidden />
      </button>
    </nav>
  )
}
