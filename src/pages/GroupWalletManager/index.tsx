import { useEffect, useMemo, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { fetchOwnedGroups } from '@/redux/asyncThunks/billing'
import { fetchOwnedAssessmentGroups } from '@/redux/asyncThunks/assessment'
import {
  GroupAssessmentView,
  GroupBudgetView,
  OwnedGroupsList,
} from './components'

enum GroupView {
  BUDGET = 'budget',
  ASSESSMENT = 'assessment',
}

const VIEW_PARAM = 'view'

const GroupWalletManager = () => {
  const dispatch = useAppDispatch()
  const { ownedGroups, ownedGroupsLoading, ownedGroupsLoaded } = useAppSelector(
    (state) => state.billing
  )
  const [searchParams, setSearchParams] = useSearchParams()
  const view =
    searchParams.get(VIEW_PARAM) === GroupView.ASSESSMENT
      ? GroupView.ASSESSMENT
      : GroupView.BUDGET

  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null)

  useEffect(() => {
    dispatch(fetchOwnedGroups())
    dispatch(fetchOwnedAssessmentGroups())
  }, [dispatch])

  useEffect(() => {
    if (selectedGroupId === null && ownedGroups.length > 0) {
      setSelectedGroupId(ownedGroups[0].id)
    }
    if (
      selectedGroupId !== null &&
      !ownedGroups.some((g) => g.id === selectedGroupId)
    ) {
      setSelectedGroupId(ownedGroups[0]?.id ?? null)
    }
  }, [ownedGroups, selectedGroupId])

  const selectedGroup = useMemo(
    () => ownedGroups.find((g) => g.id === selectedGroupId) ?? null,
    [ownedGroups, selectedGroupId]
  )

  if (ownedGroupsLoading && !ownedGroupsLoaded) {
    return (
      <div className='container mx-auto space-y-6 p-6'>
        <Skeleton className='h-10 w-64' />
        <div className='grid gap-4 lg:grid-cols-[320px_1fr]'>
          <Skeleton className='h-64 w-full' />
          <Skeleton className='h-64 w-full' />
        </div>
      </div>
    )
  }

  if (ownedGroupsLoaded && ownedGroups.length === 0) {
    return <Navigate to='/billing/' replace />
  }

  return (
    <div className='container mx-auto space-y-6 p-6'>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className='flex items-center gap-3'
      >
        <div className='rounded-lg bg-muted p-2'>
          <Users className='h-6 w-6 text-foreground' />
        </div>
        <div>
          <h1 className='text-3xl font-bold tracking-tight'>Group Wallet</h1>
          <p className='text-sm text-muted-foreground'>
            Manage the budget and run assessments for the groups you own.
          </p>
        </div>
      </motion.div>

      <div className='grid gap-4 lg:grid-cols-[320px_1fr]'>
        <div data-tour='group-wallet-groups'>
          <OwnedGroupsList
            groups={ownedGroups}
            selectedGroupId={selectedGroupId}
            onSelect={setSelectedGroupId}
          />
        </div>

        {selectedGroup && (
          <Tabs
            value={view}
            onValueChange={(next) =>
              setSearchParams({ [VIEW_PARAM]: next }, { replace: true })
            }
            className='min-w-0'
          >
            <TabsList>
              <TabsTrigger value={GroupView.BUDGET}>Budget</TabsTrigger>
              <TabsTrigger value={GroupView.ASSESSMENT}>Assessment</TabsTrigger>
            </TabsList>
            {/* Both stay mounted so a half-written form survives a tab switch. */}
            <TabsContent
              value={GroupView.BUDGET}
              forceMount
              className='mt-4 data-[state=inactive]:hidden'
            >
              <GroupBudgetView key={selectedGroup.id} group={selectedGroup} />
            </TabsContent>
            <TabsContent
              value={GroupView.ASSESSMENT}
              forceMount
              className='mt-4 data-[state=inactive]:hidden'
            >
              <GroupAssessmentView
                key={selectedGroup.id}
                group={selectedGroup}
              />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  )
}

export default GroupWalletManager
