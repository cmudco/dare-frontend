import { Check, Lock, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import {
  closeAssessmentRules,
  selectRunningAssessment,
} from '@/redux/assessmentSlice'
import { AssessmentFeature } from '@/redux/types/assessment'
import { ASSESSMENT_FEATURE_LABELS, formatMoment } from '@/utils/assessment'
import AssessmentRuleList from './AssessmentRuleList'

const ALWAYS_ALLOWED = ['Chat, in as many chats as you need', 'Pasted images']
const ALWAYS_LOCKED = [
  'Your earlier chats, files and memory',
  'Sources, projects and templates',
  'Workflows, research and agents',
]

/** Takes the chat list's place to show what the running assessment allows. */
const AssessmentRulesPanel = () => {
  const dispatch = useAppDispatch()
  const assessment = useAppSelector(selectRunningAssessment)

  if (!assessment) return null

  const features = Object.values(AssessmentFeature)
  const labelsOf = (allowed: boolean) =>
    features
      .filter(
        (feature) => assessment.allowedFeatures.includes(feature) === allowed
      )
      .map((feature) => ASSESSMENT_FEATURE_LABELS[feature])

  return (
    <aside
      aria-label='Assessment rules'
      className='flex h-full max-w-[280px] min-w-[280px] flex-col border border-border bg-sidebar text-sidebar-foreground'
    >
      <div className='flex shrink-0 items-center justify-between gap-2 border-b border-border p-4'>
        <h2 className='text-sm font-semibold'>Assessment rules</h2>
        <Button
          variant='ghost'
          size='icon'
          className='h-7 w-7'
          onClick={() => dispatch(closeAssessmentRules())}
          aria-label='Close rules and show chats'
        >
          <X className='h-4 w-4' />
        </Button>
      </div>
      <div className='min-h-0 flex-1 space-y-5 overflow-y-auto p-4'>
        <div>
          <p className='text-base leading-snug font-semibold'>
            {assessment.title}
          </p>
          <p className='mt-1 text-sm text-muted-foreground'>
            Ends {formatMoment(assessment.endsAt)}
          </p>
        </div>
        {assessment.studentNote && (
          <section className='rounded-lg border border-border bg-background p-3'>
            <h3 className='mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
              {assessment.instructor
                ? `From ${assessment.instructor}`
                : 'From your instructor'}
            </h3>
            <p className='text-sm whitespace-pre-wrap'>
              {assessment.studentNote}
            </p>
          </section>
        )}
        <AssessmentRuleList
          title='You can use'
          icon={Check}
          items={[...ALWAYS_ALLOWED, ...labelsOf(true)]}
        />
        <AssessmentRuleList
          title='Locked until it ends'
          icon={Lock}
          items={[...labelsOf(false), ...ALWAYS_LOCKED]}
        />
        <p className='text-xs leading-relaxed text-muted-foreground'>
          Your instructor can read every chat you make during the assessment,
          including messages you edit or delete.
        </p>
      </div>
    </aside>
  )
}

export default AssessmentRulesPanel
