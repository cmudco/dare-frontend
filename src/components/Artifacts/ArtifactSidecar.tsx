import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSelector } from 'react-redux'
import { X, Maximize2, Minimize2 } from 'lucide-react'
import {
  closeArtifact,
  openArtifact,
  selectMadeInChat,
  selectOpenArtifact,
  setSidecarTab,
  setSidecarWidth,
  toggleSidecarFullscreen,
} from '@/redux/artifactSlice'
import { useAppDispatch } from '@/redux/hooks'
import { RootState } from '@/redux/store'
import type { ArtifactSidecarTab } from '@/redux/types/artifact'
import {
  ARTIFACT_SIDECAR_DESKTOP_BREAKPOINT,
  ARTIFACT_SIDECAR_MAX_VIEWPORT_FRACTION,
  ARTIFACT_SIDECAR_MAX_WIDTH,
  ARTIFACT_SIDECAR_MIN_WIDTH,
  ARTIFACT_SIDECAR_OVERLAY_VIEWPORT_FRACTION,
  CONVERSATION_MIN_WIDTH,
} from '@/utils/constants/layout'
import { cn } from '@/lib/utils'
import { formatRelativeDate } from '@/utils/dateUtils'
import { resolveSidecarTab, sidecarTabsFor } from '@/utils/artifactEditing'
import { Button } from '../ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import ArtifactActions from './ArtifactActions'
import ArtifactVersionDropdown from './ArtifactVersionDropdown'
import ArtifactView from './ArtifactView'
import { KINDS } from './kinds'

const TAB_LABELS: Record<Exclude<ArtifactSidecarTab, 'all'>, string> = {
  preview: 'Preview',
  code: 'Code',
  split: 'Split',
}

/** What lies open beside the chat, and a list of everything made in it. */
const ArtifactSidecar: React.FC = () => {
  const dispatch = useAppDispatch()
  const { sidecarWidth, sidecarFullscreen, sidecarTab } = useSelector(
    (state: RootState) => state.artifact
  )
  const activeArtifact = useSelector(selectOpenArtifact)
  const madeInChat = useSelector(selectMadeInChat)
  const isReadOnly = useSelector(
    (state: RootState) =>
      state.conversation.activeConversation?.isOwner === false
  )
  const dragStartXRef = useRef(0)
  const dragStartWidthRef = useRef(sidecarWidth)
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === 'undefined'
      ? ARTIFACT_SIDECAR_DESKTOP_BREAKPOINT
      : window.innerWidth
  )
  const activeTab = activeArtifact
    ? resolveSidecarTab(activeArtifact, sidecarTab)
    : sidecarTab

  const isOverlay = useMemo(() => {
    return (
      !sidecarFullscreen &&
      (viewportWidth < ARTIFACT_SIDECAR_DESKTOP_BREAKPOINT ||
        viewportWidth - sidecarWidth < CONVERSATION_MIN_WIDTH)
    )
  }, [sidecarFullscreen, sidecarWidth, viewportWidth])

  const clampWidth = useCallback(
    (width: number, nextViewportWidth = viewportWidth, overlay = isOverlay) => {
      const maxFraction = overlay
        ? ARTIFACT_SIDECAR_OVERLAY_VIEWPORT_FRACTION
        : ARTIFACT_SIDECAR_MAX_VIEWPORT_FRACTION
      const maxWidth = Math.max(
        ARTIFACT_SIDECAR_MIN_WIDTH,
        Math.min(nextViewportWidth * maxFraction, ARTIFACT_SIDECAR_MAX_WIDTH)
      )

      return Math.min(Math.max(width, ARTIFACT_SIDECAR_MIN_WIDTH), maxWidth)
    },
    [isOverlay, viewportWidth]
  )

  useEffect(() => {
    const handleViewportResize = () => {
      setViewportWidth(window.innerWidth)
    }

    window.addEventListener('resize', handleViewportResize)
    handleViewportResize()

    return () => window.removeEventListener('resize', handleViewportResize)
  }, [])

  useEffect(() => {
    const savedWidth = Number(localStorage.getItem('artifactSidecarWidth'))
    if (Number.isFinite(savedWidth) && savedWidth > 0) {
      dispatch(
        setSidecarWidth(
          clampWidth(
            savedWidth,
            viewportWidth,
            viewportWidth < ARTIFACT_SIDECAR_DESKTOP_BREAKPOINT
          )
        )
      )
    }
    // Load persisted width once after viewport measurement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch])

  useEffect(() => {
    localStorage.setItem('artifactSidecarWidth', String(sidecarWidth))
  }, [sidecarWidth])

  useEffect(() => {
    const clampedWidth = clampWidth(sidecarWidth)
    if (clampedWidth !== sidecarWidth) {
      dispatch(setSidecarWidth(clampedWidth))
    }
  }, [clampWidth, dispatch, sidecarWidth])

  const handleResizeStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (sidecarFullscreen) return

    dragStartXRef.current = event.clientX
    dragStartWidthRef.current = sidecarWidth
    event.currentTarget.setPointerCapture(event.pointerId)

    const handleMove = (moveEvent: PointerEvent) => {
      const delta = dragStartXRef.current - moveEvent.clientX
      const nextWidth = clampWidth(
        dragStartWidthRef.current + delta,
        window.innerWidth,
        false
      )
      dispatch(setSidecarWidth(nextWidth))
    }

    const handleUp = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
  }

  if (!activeArtifact) return null
  const { label, icon: Icon } = KINDS[activeArtifact.kind]

  return (
    <div
      className={cn(
        'flex h-full shrink-0 flex-col',
        'border-l border-border bg-background',
        isOverlay
          ? 'absolute inset-y-0 right-0 z-40 max-w-full shadow-2xl'
          : 'relative',
        sidecarFullscreen && 'fixed inset-0 z-50 border-l-0'
      )}
      style={
        sidecarFullscreen
          ? undefined
          : { width: clampWidth(sidecarWidth), maxWidth: '100%' }
      }
    >
      {!sidecarFullscreen && !isOverlay && (
        <div
          role='separator'
          aria-orientation='vertical'
          onPointerDown={handleResizeStart}
          className='absolute top-0 -left-1 z-10 h-full w-2 cursor-col-resize touch-none hover:bg-primary/20'
          title='Resize artifact panel'
        />
      )}

      {/* Header */}
      <div className='flex items-center justify-between border-b border-border px-4 py-3'>
        <div className='flex min-w-0 items-center gap-3'>
          <div className='flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
            <Icon className='h-5 w-5' />
          </div>
          <div className='flex min-w-0 flex-col'>
            <div className='flex items-center gap-2'>
              <h2 className='truncate font-medium text-foreground'>
                {activeArtifact.title}
              </h2>
              <ArtifactVersionDropdown artifact={activeArtifact} />
            </div>
            <span className='truncate text-xs text-muted-foreground'>
              {label}
            </span>
          </div>
        </div>
        <div className='flex items-center gap-1'>
          <ArtifactActions artifact={activeArtifact} />
          <Button
            variant='ghost'
            size='icon'
            onClick={() => dispatch(toggleSidecarFullscreen())}
            className='h-8 w-8 text-muted-foreground hover:text-foreground'
            title={sidecarFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {sidecarFullscreen ? (
              <Minimize2 className='h-4 w-4' />
            ) : (
              <Maximize2 className='h-4 w-4' />
            )}
          </Button>
          <Button
            variant='ghost'
            size='icon'
            onClick={() => dispatch(closeArtifact())}
            className='h-8 w-8 text-muted-foreground hover:text-foreground'
            title='Close'
          >
            <X className='h-4 w-4' />
          </Button>
        </div>
      </div>

      {/* Content: preview / all-artifacts tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          dispatch(setSidecarTab(value as ArtifactSidecarTab))
        }
        className='flex min-h-0 flex-1 flex-col'
      >
        <div className='shrink-0 border-b border-border px-4 py-2'>
          <TabsList className='h-8'>
            {sidecarTabsFor(activeArtifact)
              .filter((tab) => tab !== 'all')
              .map((tab) => (
                <TabsTrigger
                  key={tab}
                  value={tab}
                  className='h-6 px-2.5 text-xs'
                >
                  {TAB_LABELS[tab as Exclude<ArtifactSidecarTab, 'all'>]}
                </TabsTrigger>
              ))}
            <TabsTrigger value='all' className='h-6 px-2.5 text-xs'>
              All artifacts ({madeInChat.length})
            </TabsTrigger>
          </TabsList>
        </div>

        {activeTab !== 'all' && (
          <TabsContent
            value={activeTab}
            className='mt-0 min-h-0 flex-1 overflow-hidden'
          >
            <ArtifactView
              key={activeArtifact.id}
              artifact={activeArtifact}
              view={activeTab}
              readOnly={isReadOnly}
            />
          </TabsContent>
        )}

        <TabsContent
          value='all'
          className='mt-0 min-h-0 flex-1 overflow-y-auto p-4'
        >
          {madeInChat.length === 0 ? (
            <p className='py-8 text-center text-sm text-muted-foreground'>
              No artifacts in this conversation yet.
            </p>
          ) : (
            <div className='space-y-2'>
              {madeInChat.map((item) => {
                const { label, icon: Icon } = KINDS[item.kind]
                return (
                  <button
                    key={item.id}
                    onClick={() => dispatch(openArtifact(item))}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-all',
                      item.id === activeArtifact.id
                        ? 'border-ring bg-accent'
                        : 'border-border bg-card hover:border-ring hover:bg-accent'
                    )}
                  >
                    <div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground'>
                      <Icon className='h-5 w-5' />
                    </div>
                    <div className='min-w-0 flex-1'>
                      <div className='truncate text-sm font-medium text-foreground'>
                        {item.title}
                      </div>
                      <div className='mt-0.5 truncate text-xs text-muted-foreground'>
                        {label} · v{item.version} ·{' '}
                        {formatRelativeDate(item.createdAt)}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default ArtifactSidecar
