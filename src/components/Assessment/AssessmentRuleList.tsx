import type { LucideIcon } from 'lucide-react'

interface AssessmentRuleListProps {
  title: string
  items: string[]
  icon: LucideIcon
}

/** One titled list in the rules panel, each line marked with the same icon. */
const AssessmentRuleList = ({
  title,
  items,
  icon: Icon,
}: AssessmentRuleListProps) => (
  <section>
    <h3 className='mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase'>
      {title}
    </h3>
    <ul className='space-y-1.5'>
      {items.map((item) => (
        <li key={item} className='flex items-start gap-2 text-sm'>
          <Icon className='mt-0.5 h-3.5 w-3.5 shrink-0' aria-hidden />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </section>
)

export default AssessmentRuleList
