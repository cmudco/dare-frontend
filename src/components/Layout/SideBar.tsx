import { useState, useEffect, useCallback } from 'react'
import { useLocation } from 'react-router-dom'
import {
  RectangleGroupIcon,
  ChatBubbleLeftIcon,
  FolderOpenIcon,
  QuestionMarkCircleIcon,
  Cog8ToothIcon,
  CreditCardIcon,
  AcademicCapIcon,
  BeakerIcon,
  ArrowTopRightOnSquareIcon,
  RectangleStackIcon,
  ShareIcon,
} from '@heroicons/react/24/outline'
import { ChevronLeftIcon } from '@heroicons/react/20/solid'
import { TooltipProvider } from '../ui/tooltip'
import SidebarNavItem from './SidebarNavItem'
import { SidebarTooltip } from './SidebarTooltip'
import { useCanAccessResearch } from '@/hooks/useCanAccessResearch'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  openConversationTour,
  openPageTour,
} from '@/redux/conversationTourSlice'
import { startChat } from '@/redux/asyncThunks/askDare'
import { MY_GROUPS_PATH, SETTINGS_PATH, TEMPLATES_PATH } from '@/routes/paths'
import { UsersIcon } from '@heroicons/react/24/outline'
import { getTourPageKeyFromPath } from '@/components/ConversationTour/tourRoutes'
import {
  isResearchToolsEnabled,
  researchToolsSignInUrl,
} from '@/utils/researchTools'
import { selectRunningAssessment } from '@/redux/assessmentSlice'
import { formatMoment, isPathOpenDuringAssessment } from '@/utils/assessment'

const PromptsIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    {...props}
  >
    <polyline points='4 17 10 11 4 5' />
    <line x1='12' x2='20' y1='19' y2='19' />
  </svg>
)

const WorkflowsIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns='http://www.w3.org/2000/svg'
    viewBox='0 0 24 24'
    fill='none'
    stroke='currentColor'
    strokeWidth='2'
    strokeLinecap='round'
    strokeLinejoin='round'
    {...props}
  >
    <rect x='16' y='16' width='6' height='6' rx='1' />
    <rect x='2' y='16' width='6' height='6' rx='1' />
    <rect x='9' y='2' width='6' height='6' rx='1' />
    <path d='M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3' />
    <path d='M12 12V8' />
  </svg>
)

// Nav items whose sub-routes (a chat, a project) keep the item highlighted.
const NESTED_ROUTE_PATHS = [
  '/conversation',
  '/projects',
  TEMPLATES_PATH,
  SETTINGS_PATH,
]

const Sidebar = () => {
  const location = useLocation()
  const dispatch = useAppDispatch()
  const [isCollapsed, setIsCollapsed] = useState(true)
  const hasOwnedGroups = useAppSelector(
    (state) => state.billing.ownedGroups.length > 0
  )
  const canAccessResearch = useCanAccessResearch()
  const runningAssessment = useAppSelector(selectRunningAssessment)
  // An assessment reports every optional feature off; its pages stay listed,
  // locked, so the student can see they will come back.
  const enableRag =
    useFeatureFlag('enableRag', true) || runningAssessment !== null
  const showResearchTools =
    useFeatureFlag('enableResearchTools') && isResearchToolsEnabled()

  const handleStartTutorial = useCallback(() => {
    const pageKey = getTourPageKeyFromPath(location.pathname)
    if (!pageKey) {
      // No tour for this page: Ask DARE can explain it instead.
      void dispatch(startChat())
      return
    }

    if (pageKey === 'conversation') {
      // Conversation tour uses its own overlay inside ConversationLayout
      dispatch(openConversationTour())
    } else {
      dispatch(openPageTour(pageKey))
    }
  }, [location.pathname, dispatch])

  // An open sidebar would cover a phone screen, so narrowing to one closes it.
  useEffect(() => {
    const narrow = window.matchMedia('(max-width: 767px)')
    const collapse = () => narrow.matches && setIsCollapsed(true)
    narrow.addEventListener('change', collapse)
    return () => narrow.removeEventListener('change', collapse)
  }, [])

  interface MenuItem {
    name: string
    icon: React.ElementType
    path: string
  }

  const menuItems: MenuItem[] = [
    { name: 'Dashboard', icon: RectangleGroupIcon, path: '/dashboard' },
    { name: 'Conversations', icon: ChatBubbleLeftIcon, path: '/conversation' },
    { name: 'Projects', icon: RectangleStackIcon, path: '/projects' },
    ...(enableRag
      ? [
          { name: 'Sources', icon: FolderOpenIcon, path: '/files' },
          {
            name: 'Knowledge graphs',
            icon: ShareIcon,
            path: '/knowledge-graphs',
          },
        ]
      : []),
    { name: 'Templates', icon: PromptsIcon, path: TEMPLATES_PATH },
    { name: 'Workflows', icon: WorkflowsIcon, path: '/workflows' },
    ...(canAccessResearch
      ? [{ name: 'Research', icon: BeakerIcon, path: '/research' }]
      : []),
  ]

  // noopener keeps the new tab from reaching back through window.opener --
  // it is a different origin holding a signed-in session, so it should not be
  // scriptable from here.
  const handleGoToResearchTools = async () => {
    const url = await researchToolsSignInUrl()
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
  }

  const isActivePath = (path: string) =>
    NESTED_ROUTE_PATHS.includes(path)
      ? location.pathname.startsWith(path)
      : location.pathname === path

  const lockedUntil = (path: string) =>
    runningAssessment && !isPathOpenDuringAssessment(path)
      ? formatMoment(runningAssessment.endsAt)
      : undefined

  const bottomItems = [
    { name: 'Cost Tracking', icon: CreditCardIcon, path: '/billing/' },
    ...(hasOwnedGroups
      ? [{ name: 'My Groups', icon: UsersIcon, path: MY_GROUPS_PATH }]
      : []),
    { name: 'Help', icon: QuestionMarkCircleIcon, path: '/help' },
    { name: 'Settings', icon: Cog8ToothIcon, path: SETTINGS_PATH },
  ]

  return (
    <TooltipProvider>
      <div
        className={`relative flex shrink-0 ${
          isCollapsed ? 'w-[80px]' : 'w-[160px] md:w-[200px] lg:w-[200px]'
        } h-full flex-col border border-t-0 border-sidebar-border bg-sidebar bg-clip-border text-sidebar-foreground transition-[width] duration-300`}
      >
        <div className='flex items-center justify-between p-4'>
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            aria-label={isCollapsed ? 'Open sidebar' : 'Close sidebar'}
            aria-expanded={!isCollapsed}
            className={`absolute top-4 -right-4 z-10 mt-1 translate-x-0 transform rounded-full border-2 border-border bg-background p-1 transition-all hover:bg-accent`}
          >
            <ChevronLeftIcon
              className={`h-5 w-5 font-bold text-primary transition-transform duration-300 ${
                isCollapsed ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
        <nav className='flex grow flex-col gap-1 overflow-x-clip p-2 font-sans text-base font-normal'>
          {menuItems.map((item) => (
            <SidebarNavItem
              key={item.name}
              {...item}
              variant='main'
              isActive={isActivePath(item.path)}
              isCollapsed={isCollapsed}
              lockedUntil={lockedUntil(item.path)}
            />
          ))}

          <div className='sticky bottom-0 z-10 mt-auto bg-sidebar'>
            {/* Tutorial button */}
            <SidebarTooltip label='Tutorial' enabled={isCollapsed}>
              <button
                onClick={handleStartTutorial}
                className='flex w-full press items-center rounded-lg p-3 text-start leading-tight outline-hidden [--press-scale:1.03_0.92] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus:bg-sidebar-accent focus:text-sidebar-accent-foreground'
              >
                <div
                  className={`relative mr-4 transition-[margin] duration-300 ${isCollapsed ? 'ml-[9px]' : ''}`}
                >
                  <AcademicCapIcon className='h-5 w-5 shrink-0 font-bold transition-all duration-300' />
                </div>
                <span
                  className={`whitespace-nowrap transition-opacity duration-300 ${isCollapsed ? 'opacity-0' : ''}`}
                >
                  Tutorial
                </span>
              </button>
            </SidebarTooltip>

            {showResearchTools && (
              <SidebarTooltip label='Research Tools' enabled={isCollapsed}>
                <button
                  onClick={handleGoToResearchTools}
                  className='flex w-full press items-center rounded-lg p-3 text-start leading-tight outline-hidden [--press-scale:1.03_0.92] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus:bg-sidebar-accent focus:text-sidebar-accent-foreground'
                >
                  <div
                    className={`relative mr-4 transition-[margin] duration-300 ${isCollapsed ? 'ml-[9px]' : ''}`}
                  >
                    <ArrowTopRightOnSquareIcon className='h-5 w-5 shrink-0 font-bold transition-all duration-300' />
                  </div>
                  <span
                    className={`whitespace-nowrap transition-opacity duration-300 ${isCollapsed ? 'opacity-0' : ''}`}
                  >
                    Research Tools
                  </span>
                </button>
              </SidebarTooltip>
            )}

            {bottomItems.map((item) => (
              <SidebarNavItem
                key={item.name}
                {...item}
                variant='footer'
                isActive={isActivePath(item.path)}
                isCollapsed={isCollapsed}
                lockedUntil={lockedUntil(item.path)}
              />
            ))}
          </div>
        </nav>
      </div>
    </TooltipProvider>
  )
}

export default Sidebar
