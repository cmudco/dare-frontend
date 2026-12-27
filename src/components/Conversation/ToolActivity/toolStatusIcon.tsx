import {
  CheckCircle,
  CirclePause,
  CircleSlash,
  Loader2,
  XCircle,
} from 'lucide-react'
import { ToolCallStatus } from '@/utils/constants/toolCalls'

/** Status icon for a tool call, shared by the row and the timeline rail. */
export const getStatusIcon = (status: ToolCallStatus, isRepaired = false) => {
  switch (status) {
    case ToolCallStatus.PENDING:
    case ToolCallStatus.EXECUTING:
      return (
        <Loader2 className='h-3.5 w-3.5 animate-spin text-muted-foreground motion-reduce:animate-none' />
      )
    case ToolCallStatus.COMPLETED:
      return <CheckCircle className='h-3.5 w-3.5 text-green-500' />
    case ToolCallStatus.FAILED:
      return isRepaired ? (
        <CheckCircle className='h-3.5 w-3.5 text-muted-foreground' />
      ) : (
        <XCircle className='h-3.5 w-3.5 text-destructive' />
      )
    case ToolCallStatus.AWAITING_APPROVAL:
      return <CirclePause className='h-3.5 w-3.5 text-primary' />
    case ToolCallStatus.CANCELLED:
      return <CircleSlash className='h-3.5 w-3.5 text-muted-foreground' />
  }
}
