import React from 'react'

interface SourceListProps {
  isEmpty: boolean
  emptyMessage: string
  children: React.ReactNode
}

const SourceList: React.FC<SourceListProps> = ({
  isEmpty,
  emptyMessage,
  children,
}) => (
  <div className='max-h-[300px] space-y-1 overflow-y-auto'>
    {children}
    {isEmpty && (
      <p className='py-4 text-center text-muted-foreground'>{emptyMessage}</p>
    )}
  </div>
)

export default SourceList
