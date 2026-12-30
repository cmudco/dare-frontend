import { useEffect, useRef, useState } from 'react'
import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete'
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from '@codemirror/commands'
import { bracketMatching } from '@codemirror/language'
import { Compartment, EditorState } from '@codemirror/state'
import {
  EditorView,
  highlightActiveLine,
  highlightSpecialChars,
  keymap,
  lineNumbers,
} from '@codemirror/view'
import { languageOf } from './editorLanguages'
import { EDITOR_LOOK } from './editorLook'

const BASICS = [
  EDITOR_LOOK,
  EditorView.contentAttributes.of({ 'aria-label': 'Source code' }),
  lineNumbers(),
  highlightSpecialChars(),
  history(),
  bracketMatching(),
  closeBrackets(),
  keymap.of([
    ...closeBracketsKeymap,
    ...defaultKeymap,
    ...historyKeymap,
    indentWithTab,
  ]),
]

/** Still takes the focus, so that a keyboard can scroll and copy it. */
const READ_ONLY = [
  EditorState.readOnly.of(true),
  EditorView.editable.of(false),
  EditorView.contentAttributes.of({ tabindex: '0' }),
]
const mode = new Compartment()

interface CodeEditorProps {
  /** What it starts with; from then on it keeps the text itself. */
  code: string
  /** How a file of this code ends, which decides its colors. */
  extension: string
  isReadOnly: boolean
  onChange?: (code: string) => void
}

/** Code with line numbers and colors, to read or to change. */
const CodeEditor = ({
  code,
  extension,
  isReadOnly,
  onChange,
}: CodeEditorProps) => {
  const place = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const [start] = useState(() =>
    EditorState.create({
      doc: code,
      extensions: [
        ...BASICS,
        languageOf(extension),
        mode.of([]),
        EditorView.updateListener.of(({ docChanged, state }) => {
          if (docChanged) onChange?.(state.doc.toString())
        }),
      ],
    })
  )

  useEffect(() => {
    if (!place.current) return
    const editor = new EditorView({ state: start, parent: place.current })
    view.current = editor
    return () => editor.destroy()
  }, [start])

  useEffect(() => {
    view.current?.dispatch({
      effects: mode.reconfigure(isReadOnly ? READ_ONLY : highlightActiveLine()),
    })
  }, [isReadOnly])

  return <div ref={place} className='h-full min-h-0 flex-1' />
}

export default CodeEditor
