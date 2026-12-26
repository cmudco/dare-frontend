/** What the user asked, sent or still waiting for its turn. */
export const QuestionBubble = ({ text }: { text: string }) => (
  <div className='flex justify-end'>
    <div className='max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm whitespace-pre-wrap text-primary-foreground'>
      {text}
    </div>
  </div>
)
