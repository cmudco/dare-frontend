import { useReadSize } from './useReadSize'

/** The size of the files read in full when they don't fit the model, else null. */
export const useFilesTooLong = () => {
  const { measured, tooLong } = useReadSize()
  return tooLong ? measured.size : null
}
