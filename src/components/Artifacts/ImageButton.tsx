import { useState } from 'react'
import { Image } from 'lucide-react'
import { fileName, triggerBrowserDownload } from '@/utils/download'
import { toast } from '@/utils/toast'
import ActionButton from './ActionButton'
import type { Frame } from './useFrame'

interface ImageButtonProps {
  title: string
  frame: Frame
}

/** Saves what a frame shows as a picture. */
const ImageButton = ({ title, frame }: ImageButtonProps) => {
  const [isTaking, setIsTaking] = useState(false)

  const savePicture = async () => {
    setIsTaking(true)
    const picture = await frame.takePicture()
    setIsTaking(false)
    if (picture) triggerBrowserDownload(picture, fileName(title, 'png'))
    else toast.error(`Couldn't make an image of "${title}".`)
  }

  return (
    <ActionButton
      icon={Image}
      label='Image'
      disabled={!frame.isDrawn || isTaking}
      onClick={savePicture}
    />
  )
}

export default ImageButton
