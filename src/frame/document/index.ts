import * as docx from 'docx'
import { handOver } from '../office/preview'
import { showPages } from './pagePreview'

type BuildDocument = (library: typeof docx) => Promise<docx.Document>

declare global {
  interface Window {
    makeDocument(build: BuildDocument): void
  }
}

const makeDocument = async (build: BuildDocument) => {
  const file = await build(docx)
  if (!(file instanceof docx.Document)) {
    throw new Error('The source must return a docx.Document.')
  }
  handOver(await docx.Packer.toArrayBuffer(file), showPages)
}

window.makeDocument = (build) => window.dareFrame.waitFor(makeDocument(build))
