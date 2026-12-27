import { useState } from 'react'
import { ArrowUpRight, Workflow } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { traitsOf } from '@/components/Artifacts/kinds'
import LegacyView from '@/components/Artifacts/legacy/LegacyView'
import type { ArtifactSource } from '@/redux/types/artifact'
import type { ArtifactKind } from '@/utils/constants/artifact'

// A renderable payload the agent emitted in chat (raw SVG/HTML/Excalidraw)
// shows as a compact card instead of a wall of markup; click renders it.
const ChatArtifactCard = ({
  kind,
  content,
}: {
  kind: ArtifactKind
  content: string
}) => {
  const [open, setOpen] = useState(false)
  const { label } = traitsOf(kind)
  const artifact: ArtifactSource = {
    kind,
    title: label,
    content,
    language: null,
  }

  return (
    <>
      <button
        type='button'
        onClick={() => setOpen(true)}
        className='not-prose my-2 flex w-full items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-left transition-colors hover:bg-muted'
      >
        <Workflow className='h-4 w-4 shrink-0 text-muted-foreground' />
        <span className='min-w-0 flex-1'>
          <span className='block text-sm font-medium'>{label}</span>
          <span className='block text-xs text-muted-foreground'>
            Click to view
          </span>
        </span>
        <ArrowUpRight className='h-4 w-4 shrink-0 text-muted-foreground' />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className='flex h-[92vh] max-w-[94vw] flex-col gap-0 overflow-hidden p-0 sm:max-w-[94vw]'>
          <DialogHeader className='shrink-0 border-b border-border px-5 py-3 pr-12 text-left'>
            <DialogTitle className='truncate text-sm'>{label}</DialogTitle>
          </DialogHeader>
          <div className='min-h-0 flex-1 overflow-auto'>
            <LegacyView artifact={artifact} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ChatArtifactCard
