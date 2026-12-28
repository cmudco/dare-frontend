import { Link } from 'react-router-dom'
import type { PickerSource } from './types'

interface SourceNoteProps {
  note: NonNullable<PickerSource['note']>
}

/** Why a source is limited; opens the page where the user can fix it. */
const SourceNote = ({ note }: SourceNoteProps) =>
  note.fixPath ? (
    <Link
      to={note.fixPath}
      title={`${note.detail} Open Sources to fix it.`}
      className='shrink-0 rounded-sm text-xs text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-current focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
    >
      {note.text}
    </Link>
  ) : (
    <span
      title={note.detail}
      className='shrink-0 text-xs text-muted-foreground'
    >
      {note.text}
    </span>
  )

export default SourceNote
