import type { OwnedGroupResponse } from '@/redux/types/billing'
import AssessmentCard from './assessment/AssessmentCard'
import AssessmentRecord from './assessment/AssessmentRecord'

interface GroupAssessmentViewProps {
  group: OwnedGroupResponse
}

/** A group's assessment: its setup, then what students did in it. */
const GroupAssessmentView = ({ group }: GroupAssessmentViewProps) => (
  <div className='space-y-4'>
    <AssessmentCard groupId={group.id} accessCode={group.accessCode} />
    <AssessmentRecord groupId={group.id} />
  </div>
)

export default GroupAssessmentView
