import { useFormikContext } from 'formik'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { AssessmentFeature } from '@/redux/types/assessment'
import { ASSESSMENT_FEATURE_LABELS } from '@/utils/assessment'
import type { AssessmentFormValues } from './assessmentForm'

const FEATURE_HINTS: Record<AssessmentFeature, string> = {
  [AssessmentFeature.WEB_SEARCH]: 'The model may search and read web pages.',
  [AssessmentFeature.ARTIFACTS]:
    'The model may draw, and make pages, slides and documents.',
  [AssessmentFeature.IMAGE_GENERATION]: 'Students may generate images.',
}

/** What students may use on top of plain chat. */
const AssessmentFeatureSwitches = () => {
  const { values, setFieldValue } = useFormikContext<AssessmentFormValues>()

  const toggle = (feature: AssessmentFeature, allowed: boolean) =>
    setFieldValue(
      'allowedFeatures',
      allowed
        ? [...values.allowedFeatures, feature]
        : values.allowedFeatures.filter((kept) => kept !== feature)
    )

  return (
    <fieldset className='space-y-3'>
      <legend className='text-sm font-medium'>Students may also use</legend>
      {Object.values(AssessmentFeature).map((feature) => (
        <div key={feature} className='flex items-center gap-3'>
          <Switch
            id={`assessment-${feature}`}
            checked={values.allowedFeatures.includes(feature)}
            onCheckedChange={(allowed) => toggle(feature, allowed)}
          />
          <Label
            htmlFor={`assessment-${feature}`}
            className='cursor-pointer font-normal'
          >
            <span className='font-medium'>
              {ASSESSMENT_FEATURE_LABELS[feature]}
            </span>
            <span className='ml-2 text-muted-foreground'>
              {FEATURE_HINTS[feature]}
            </span>
          </Label>
        </div>
      ))}
      <p className='text-xs text-muted-foreground'>
        Plain chat is always on. Sources, projects, templates, workflows,
        research, agents and memory stay locked until the assessment ends.
      </p>
    </fieldset>
  )
}

export default AssessmentFeatureSwitches
