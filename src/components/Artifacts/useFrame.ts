import { useEffect, useMemo, useRef, useState } from 'react'
import { reportArtifact } from '@/redux/asyncThunks/artifact'
import { useAppDispatch } from '@/redux/hooks'
import type { LoadedArtifact } from '@/redux/types/artifact'
import { frameDocument } from './frameDocument'
import {
  lockedWindow,
  readFrameMessage,
  type FrameKind,
  type FrameMessage,
  type FrameRequest,
} from './frameProtocol'
import { useSilence } from './useSilence'
import { useThemeTokens } from './useThemeTokens'

const PARTS_FOLDER = `${window.location.origin}/frame/${import.meta.env.FRAME_VERSION}`
/** A busy page may never answer. */
const PICTURE_TIMEOUT_MS = 10_000

/** Hears only the locked document. Returns how to stop. */
const listenTo = (
  iframe: HTMLIFrameElement,
  hear: (message: FrameMessage) => void
) => {
  const receive = ({ source, data }: MessageEvent) => {
    if (source !== lockedWindow(iframe)) return
    const message = readFrameMessage(data)
    if (message) hear(message)
  }
  window.addEventListener('message', receive)
  return () => window.removeEventListener('message', receive)
}

/** Its origin is opaque, so a request can only go to any origin. */
const ask = (iframe: HTMLIFrameElement, request: FrameRequest) =>
  lockedWindow(iframe)?.postMessage(request, '*')

/** A PNG of what the frame shows, or null when none comes in time. */
const takePicture = (iframe: HTMLIFrameElement) =>
  new Promise<Blob | null>((resolve) => {
    const finish = (bytes: ArrayBuffer | null) => {
      stopListening()
      clearTimeout(timer)
      resolve(bytes && new Blob([bytes], { type: 'image/png' }))
    }
    const stopListening = listenTo(iframe, (message) => {
      if (message.type === 'dare:picture') finish(message.bytes)
    })
    const timer = setTimeout(finish, PICTURE_TIMEOUT_MS, null)
    ask(iframe, { type: 'dare:take-picture' })
  })

/** Runs the source of a version in the locked frame and follows it. */
export const useFrame = (kind: FrameKind, artifact: LoadedArtifact) => {
  const dispatch = useAppDispatch()
  const ref = useRef<HTMLIFrameElement>(null)
  const theme = useThemeTokens(kind === 'visual' ? 'card' : 'background')
  // A later theme goes in as a message, so that nothing starts anew.
  const [firstTheme] = useState(theme)
  const [height, setHeight] = useState<number | null>(null)
  const [report, setReport] = useState<{ error: string | null } | null>(null)
  const [file, setFile] = useState<ArrayBuffer | null>(null)
  const hasReported = report !== null
  const { isSilent, wait } = useSilence(ref, !hasReported)

  const srcDoc = useMemo(
    () =>
      frameDocument({
        kind,
        title: artifact.title,
        source: artifact.content,
        folder: PARTS_FOLDER,
        ...firstTheme,
      }),
    [kind, artifact.title, artifact.content, firstTheme]
  )

  useEffect(() => {
    const iframe = ref.current
    if (!iframe) return
    return listenTo(iframe, (message) => {
      if (message.type === 'dare:size') setHeight(message.height)
      // A source can post messages of its own, so only the first ones count.
      if (message.type === 'dare:report') setReport((first) => first ?? message)
      if (message.type === 'dare:file')
        setFile((first) => first ?? message.bytes)
    })
  }, [])

  useEffect(() => {
    if (report) dispatch(reportArtifact(artifact, report.error))
  }, [artifact, dispatch, report])

  useEffect(() => {
    if (!hasReported || !ref.current || theme === firstTheme) return
    ask(ref.current, { type: 'dare:theme', ...theme })
  }, [hasReported, theme, firstTheme])

  return {
    ref,
    srcDoc,
    height,
    isDrawn: report?.error === null,
    error: report?.error ?? null,
    /** The Word or PowerPoint file that the source made. */
    file,
    isSilent,
    drawAgain: () => {
      if (!ref.current) return
      ref.current.srcdoc = srcDoc
      wait()
    },
    takePicture: async () => ref.current && takePicture(ref.current),
  }
}

export type Frame = ReturnType<typeof useFrame>
