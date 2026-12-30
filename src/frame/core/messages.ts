import type {
  FrameMessage,
  FrameRequest,
} from '@/components/Artifacts/frameProtocol'

/** DARE's page, beyond the shell that holds this document. */
const page = window.parent.parent

/** The frame's origin is opaque, so its messages can only go to any origin. */
export const tell = (message: FrameMessage, transfer: Transferable[] = []) =>
  page.postMessage(message, '*', transfer)

export const onRequest = (answer: (request: FrameRequest) => void) =>
  window.addEventListener(
    'message',
    ({ source, data }: MessageEvent<FrameRequest>) => {
      if (source === page) answer(data)
    }
  )
