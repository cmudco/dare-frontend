import { useState } from 'react'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAppDispatch } from '@/redux/hooks'
import {
  clearUserOverride,
  refreshGroupMembers,
} from '@/redux/asyncThunks/billing'
import type {
  OwnedGroupMember,
  OwnedGroupResponse,
} from '@/redux/types/billing'
import { toast } from '@/utils/toast'
import AllocateModal from './AllocateModal'
import BudgetCard from './BudgetCard'
import GatewayAllowanceCard from './GatewayAllowanceCard'
import GroupPolicyCard from './GroupPolicyCard'
import MemberBalancesTable from './MemberBalancesTable'
import UserOverrideModal from './UserOverrideModal'

interface GroupBudgetViewProps {
  group: OwnedGroupResponse
}

/** A group's money: its budget, refill policy and each member's balance. */
const GroupBudgetView = ({ group }: GroupBudgetViewProps) => {
  const dispatch = useAppDispatch()
  const { groupWallet } = group
  const [allocateMember, setAllocateMember] = useState<OwnedGroupMember | null>(
    null
  )
  const [overrideMember, setOverrideMember] = useState<OwnedGroupMember | null>(
    null
  )

  const handleClearOverride = async (member: OwnedGroupMember) => {
    if (!groupWallet) return
    try {
      await dispatch(
        clearUserOverride({ groupWalletId: groupWallet.id, userId: member.id })
      ).unwrap()
      // Re-fetch so effectivePolicy badge reflects the group/system fallthrough
      dispatch(refreshGroupMembers(groupWallet.id))
      toast.success('Override cleared.')
    } catch {
      toast.error('Could not clear override.')
    }
  }

  return (
    <div className='space-y-4'>
      <div data-tour='group-wallet-budget'>
        <BudgetCard groupWallet={groupWallet} accessCode={group.accessCode} />
      </div>

      {groupWallet ? (
        <>
          <GroupPolicyCard groupWallet={groupWallet} />
          <GatewayAllowanceCard groupWallet={groupWallet} />
        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className='text-lg font-medium'>Refill policy</CardTitle>
            <CardDescription>
              This group has no wallet yet. Ask a platform admin to initialise
              one.
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card data-tour='group-wallet-members'>
        <CardHeader>
          <CardTitle className='text-lg font-medium'>Members</CardTitle>
          <CardDescription>
            Balances, refill policies and gateway allowance use for everyone in{' '}
            <span className='font-medium'>{group.accessCode}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MemberBalancesTable
            members={group.members}
            onAllocate={setAllocateMember}
            onEditOverride={setOverrideMember}
            onClearOverride={handleClearOverride}
          />
        </CardContent>
      </Card>

      {groupWallet && (
        <>
          <AllocateModal
            open={allocateMember !== null}
            onOpenChange={(open) => !open && setAllocateMember(null)}
            member={allocateMember}
            groupWalletId={groupWallet.id}
            budgetBalance={groupWallet.budgetBalance}
          />
          <UserOverrideModal
            open={overrideMember !== null}
            onOpenChange={(open) => !open && setOverrideMember(null)}
            member={overrideMember}
            groupWalletId={groupWallet.id}
          />
        </>
      )}
    </div>
  )
}

export default GroupBudgetView
