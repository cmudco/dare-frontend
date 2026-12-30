import type { Emotion, FeedbackCategory } from '@/redux/types/feedback'

interface EmotionOption {
  value: Emotion
  emoji: string
  label: string
}

interface CategoryOption {
  value: FeedbackCategory
  icon: string
  label: string
  description: string
}

export const EMOTION_OPTIONS: EmotionOption[] = [
  {
    value: 'love',
    emoji: '😍',
    label: 'Love it',
  },
  {
    value: 'happy',
    emoji: '😊',
    label: 'Happy',
  },
  {
    value: 'neutral',
    emoji: '😐',
    label: 'Neutral',
  },
  {
    value: 'confused',
    emoji: '😕',
    label: 'Confused',
  },
  {
    value: 'sad',
    emoji: '😢',
    label: 'Sad',
  },
]

// Category options
export const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    value: 'bug',
    icon: '🐛',
    label: 'Bug Report',
    description: "Something isn't working right",
  },
  {
    value: 'idea',
    icon: '💡',
    label: 'Feature Idea',
    description: 'Suggest a new feature',
  },
  {
    value: 'ui',
    icon: '🎨',
    label: 'UI/UX',
    description: 'Design or usability feedback',
  },
  {
    value: 'performance',
    icon: '⚡',
    label: 'Performance',
    description: 'Speed or loading issues',
  },
  {
    value: 'docs',
    icon: '📚',
    label: 'Documentation',
    description: 'Help docs or guides',
  },
  {
    value: 'other',
    icon: '💬',
    label: 'Other',
    description: 'General feedback',
  },
]
