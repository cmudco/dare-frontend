import { UPLOAD_BATCH_BYTES } from '@/utils/constants/file'

/** Files grouped so no request carries more than maxFiles files or
 *  UPLOAD_BATCH_BYTES. A file larger than that goes up on its own. */
export const toUploadBatches = (files: File[], maxFiles: number): File[][] => {
  const batches: File[][] = []
  let batchBytes = 0
  for (const file of files) {
    const batch = batches[batches.length - 1]
    if (
      batch &&
      batch.length < maxFiles &&
      batchBytes + file.size <= UPLOAD_BATCH_BYTES
    ) {
      batch.push(file)
      batchBytes += file.size
    } else {
      batches.push([file])
      batchBytes = file.size
    }
  }
  return batches
}
