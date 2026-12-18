import { useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from '@/redux/store'
import { addAttachedImage } from '@/redux/conversationSlice'
import { attachChatFiles } from '@/redux/asyncThunks/conversation'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'
import {
  documentUploadProblem,
  MEDIA_MIME,
  readAttachedImage,
} from '@/utils/files'
import { toast } from '@/utils/toast'

const isImage = (file: File) => file.type.startsWith('image/')

/** Why a non-image file can't be read in chat, or null when it can. */
const chatDocumentProblem = (file: File, documentsOn: boolean) => {
  if (MEDIA_MIME.test(file.type))
    return `“${file.name}” is audio or video; chat reads images and documents.`
  if (!documentsOn)
    return `“${file.name}” can't be attached: document sources are turned off.`
  return documentUploadProblem(file)
}

/** Drop any file on the chat: images go to the model, documents are saved
 *  to the user's files and read in full in this chat. */
export const useChatFileDrop = () => {
  const dispatch = useDispatch<AppDispatch>()
  const conversationId = useSelector(
    (state: RootState) => state.conversation.activeConversation?.conversationId
  )
  const documentsOn = useFeatureFlag('enableRag', true)
  const [isDragging, setIsDragging] = useState(false)
  const dragDepth = useRef(0)

  const attach = async (files: File[], chatId: string) => {
    const documents: File[] = []
    const problems: string[] = []
    files.forEach((file) => {
      if (isImage(file)) {
        readAttachedImage(file)
          .then((image) => dispatch(addAttachedImage(image)))
          .catch(() => toast.error(`Couldn't read “${file.name}”.`))
        return
      }
      const problem = chatDocumentProblem(file, documentsOn)
      if (problem) problems.push(problem)
      else documents.push(file)
    })
    if (problems.length) toast.error(problems.join(' '))
    if (!documents.length) return

    const result = await dispatch(
      attachChatFiles({ conversationId: chatId, files: documents })
    )
    if (attachChatFiles.rejected.match(result)) {
      toast.error(result.payload ?? "Couldn't attach the files. Try again.")
    }
  }

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault()
    dragDepth.current++
    if (conversationId && e.dataTransfer.types.includes('Files')) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    dragDepth.current--
    if (dragDepth.current === 0) setIsDragging(false)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = conversationId ? 'copy' : 'none'
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    if (conversationId)
      void attach(Array.from(e.dataTransfer.files), conversationId)
  }

  // A drag cancelled outside the window never fires dragleave here.
  useEffect(() => {
    const stopDragging = () => {
      dragDepth.current = 0
      setIsDragging(false)
    }
    window.addEventListener('dragend', stopDragging)
    window.addEventListener('drop', stopDragging)
    return () => {
      window.removeEventListener('dragend', stopDragging)
      window.removeEventListener('drop', stopDragging)
    }
  }, [])

  return {
    isDragging,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
  }
}
