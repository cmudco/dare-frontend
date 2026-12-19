/**
 * OmpImportPanel
 *
 * Import an Open Memory Protocol file, pasted or as a zip or tar bundle, and
 * read its receipt. A file is a set of claims by the system that wrote it, so
 * whatever is accepted waits as held.
 */
import { ChangeEvent, useMemo, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  getMemoryItems,
  getRetiredMemoryItems,
  importOmpMemory,
  releaseOmpImports,
} from '@/redux/asyncThunks/memory'
import type { OmpImportRun } from '@/redux/types/memory'
import { toast } from '@/utils/toast'
import { Button } from '@/components/ui/button'
import { DialogFooter } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import OmpImportReceipt from './OmpImportReceipt'

interface FilePreview {
  memories: number
  origin: string
}

const memories = (count: number) =>
  `${count} ${count === 1 ? 'memory' : 'memories'}`

const isJsonFile = (file: File) =>
  file.type === 'application/json' || file.name.endsWith('.json')

const OmpImportPanel = ({ onDone }: { onDone: () => void }) => {
  const dispatch = useAppDispatch()
  const importing = useAppSelector((state) => state.memory.importing)

  const [raw, setRaw] = useState('')
  // A zip or tar is sent as it is and read on the server.
  const [bundle, setBundle] = useState<File | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [run, setRun] = useState<OmpImportRun | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const parsed = useMemo((): FilePreview | string | null => {
    if (!raw.trim()) return null
    try {
      const data = JSON.parse(raw)
      // Older drafts nested the header under "manifest".
      const header = data?.manifest ?? data
      if (!header?.protocol_version || !Array.isArray(data?.memories)) {
        return 'That is not an Open Memory Protocol file.'
      }
      return {
        memories: data.memories.length,
        origin: String(header.origin ?? 'an unnamed system'),
      }
    } catch {
      return 'That is not valid JSON.'
    }
  }, [raw])

  const preview = typeof parsed === 'object' ? parsed : null
  const parseError = typeof parsed === 'string' ? parsed : null

  const refreshItems = () => {
    dispatch(getMemoryItems())
    dispatch(getRetiredMemoryItems())
  }

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (isJsonFile(file)) {
      setBundle(null)
      file.text().then(setRaw)
    } else {
      setRaw('')
      setBundle(file)
    }
  }

  const handleImport = async () => {
    setFailure(null)
    const result = await dispatch(importOmpMemory(bundle ?? JSON.parse(raw)))
    if (importOmpMemory.fulfilled.match(result)) {
      setRun(result.payload)
      refreshItems()
    } else {
      setFailure(String(result.payload))
    }
  }

  const handleRelease = async () => {
    if (!run) return
    const result = await dispatch(releaseOmpImports())
    if (releaseOmpImports.fulfilled.match(result)) {
      const { released, stillHeld } = result.payload
      toast.success(
        stillHeld > 0
          ? `Released ${memories(released)}; ${stillHeld} sensitive ${stillHeld === 1 ? 'one stays' : 'ones stay'} held`
          : `Released ${memories(released)}`
      )
      refreshItems()
      onDone()
    }
  }

  if (run) {
    return (
      <OmpImportReceipt
        run={run}
        releasing={importing}
        onDone={onDone}
        onRelease={handleRelease}
      />
    )
  }

  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-2'>
        <Button
          variant='outline'
          size='sm'
          onClick={() => fileInput.current?.click()}
        >
          Choose file
        </Button>
        <input
          ref={fileInput}
          type='file'
          accept='.json,.zip,.tar,.tgz,.gz,application/json,application/zip'
          onChange={handleFile}
          className='hidden'
        />
        <span className='text-xs text-muted-foreground'>
          a .json file or a .zip or .tar bundle, or paste below
        </span>
      </div>
      <Textarea
        value={raw}
        onChange={(event) => {
          setBundle(null)
          setRaw(event.target.value)
        }}
        placeholder='{ "protocol_version": "0.6", "origin": "…", "memories": [ … ] }'
        className='h-40 font-mono text-xs'
      />
      {(parseError || failure) && (
        <p className='text-xs text-destructive'>{parseError || failure}</p>
      )}
      {preview && (
        <p className='text-xs text-muted-foreground'>
          {memories(preview.memories)} from{' '}
          <span className='font-mono'>{preview.origin}</span>.
        </p>
      )}
      {bundle && (
        <p className='text-xs text-muted-foreground'>
          <span className='font-mono'>{bundle.name}</span> is a bundle. It is
          opened and checked when you import it.
        </p>
      )}
      <DialogFooter>
        <Button
          onClick={handleImport}
          disabled={!(preview || bundle) || importing}
        >
          {importing && <Loader2 className='h-4 w-4 animate-spin' />}
          Import as held
        </Button>
      </DialogFooter>
    </div>
  )
}

export default OmpImportPanel
