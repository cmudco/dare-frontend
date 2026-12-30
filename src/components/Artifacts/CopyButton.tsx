import { useEffect, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from '@/utils/toast'
import ActionButton from './ActionButton'

const CopyButton = ({ text }: { text: string }) => {
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(setIsCopied, 2000, false)
    return () => clearTimeout(timer)
  }, [isCopied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setIsCopied(true)
    } catch {
      toast.error("Couldn't copy this.")
    }
  }

  return (
    <ActionButton
      icon={isCopied ? Check : Copy}
      label={isCopied ? 'Copied' : 'Copy'}
      onClick={copy}
    />
  )
}

export default CopyButton
