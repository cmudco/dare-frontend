import { AnimatePresence, motion } from 'framer-motion'
import {
  captureScreenshot,
  prevStep,
  removeScreenshot,
  setCategory,
  setEmotion,
  setMessage,
  skipCategory,
  submitFeedback,
} from '@/redux/feedbackSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { FeedbackStep } from './types'
import { stepVariants } from './animations'
import { CategoryStep } from './steps/CategoryStep'
import { DetailsStep } from './steps/DetailsStep'
import { EmotionStep } from './steps/EmotionStep'
import { ThankYouStep } from './steps/ThankYouStep'

const FORM_STEPS: FeedbackStep[] = ['emotion', 'category', 'details']

export const FeedbackForm = () => {
  const dispatch = useAppDispatch()
  const { currentStep, direction, data, isSubmitting, isCapturingScreenshot } =
    useAppSelector((state) => state.feedback)
  const currentStepIndex = FORM_STEPS.indexOf(currentStep)

  return (
    <div className='h-full overflow-x-hidden overflow-y-auto p-4'>
      {currentStep !== 'thankyou' && (
        <div className='mb-3 flex items-center gap-1.5'>
          {FORM_STEPS.map((step, index) => (
            <motion.div
              key={step}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: index * 0.05 }}
              className={`h-2 w-2 rounded-full transition-all duration-300 ${
                index === currentStepIndex
                  ? 'w-4 bg-primary'
                  : index < currentStepIndex
                    ? 'bg-green-500'
                    : 'bg-muted-foreground/30'
              } `}
            />
          ))}
        </div>
      )}
      <AnimatePresence mode='wait' custom={direction}>
        <motion.div
          key={currentStep}
          custom={direction}
          variants={stepVariants}
          initial='enter'
          animate='center'
          exit='exit'
        >
          {currentStep === 'emotion' && (
            <EmotionStep
              selectedEmotion={data.emotion}
              onSelect={(emotion) => dispatch(setEmotion(emotion))}
            />
          )}
          {currentStep === 'category' && (
            <CategoryStep
              selectedCategory={data.category}
              onSelect={(category) => dispatch(setCategory(category))}
              onBack={() => dispatch(prevStep())}
              onSkip={() => dispatch(skipCategory())}
            />
          )}
          {currentStep === 'details' && (
            <DetailsStep
              message={data.message}
              screenshot={data.screenshot}
              isSubmitting={isSubmitting}
              isCapturingScreenshot={isCapturingScreenshot}
              onMessageChange={(message) => dispatch(setMessage(message))}
              onCaptureScreenshot={() => dispatch(captureScreenshot())}
              onRemoveScreenshot={() => dispatch(removeScreenshot())}
              onSubmit={() => dispatch(submitFeedback())}
              onBack={() => dispatch(prevStep())}
            />
          )}
          {currentStep === 'thankyou' && <ThankYouStep />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
