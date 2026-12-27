import { useLocation, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { holdAction } from '@/redux/artifactSlice'
import { discardChanges } from '@/redux/asyncThunks/artifact'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { PANEL_ID } from './usePanelFocus'

/** Asks before typed text is lost, whatever would take the editor away. */
const DiscardDialog = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isAsking = useAppSelector((state) => state.artifact.heldAction !== null)
  const chat = useAppSelector((state) => state.conversation.activeConversation)

  const keepEditing = () => {
    dispatch(holdAction(null))
    // A link has changed the address already.
    const address = chat && `/conversation/${chat.conversationId}`
    if (address && address !== pathname) navigate(address)
  }
  const returnFocus = (event: Event) => {
    event.preventDefault()
    document.getElementById(PANEL_ID)?.focus()
  }

  return (
    <Dialog open={isAsking} onOpenChange={(isOpen) => !isOpen && keepEditing()}>
      <DialogContent
        className='sm:max-w-md'
        // The second half of a double click on Close would answer it.
        onPointerDownOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={returnFocus}
      >
        <DialogHeader>
          <DialogTitle>Discard your changes?</DialogTitle>
          <DialogDescription>They have not been saved.</DialogDescription>
        </DialogHeader>
        <DialogFooter className='gap-2 sm:gap-0'>
          <Button variant='outline' onClick={keepEditing}>
            Keep editing
          </Button>
          <Button
            variant='destructive'
            onClick={() => dispatch(discardChanges())}
          >
            Discard
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DiscardDialog
