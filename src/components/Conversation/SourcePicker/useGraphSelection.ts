import { useCallback, useEffect, useMemo, useState } from 'react'
import type { UnknownAction } from '@reduxjs/toolkit'
import { listGraphsAPI } from '@/api/knowledgeGraph'
import { updateConversation } from '@/redux/asyncThunks/conversation'
import {
  updateRagMode,
  updateSelectedEmbeddings,
  updateSelectedGraphIds,
} from '@/redux/conversationSlice'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import type { MyFile } from '@/redux/types/files'
import type { KnowledgeGraphSummary } from '@/redux/types/knowledgeGraph'
import { RagMode } from '@/utils/constants/conversation'
import { FileStatus } from '@/utils/constants/file'
import { toast } from '@/utils/toast'

interface UseGraphSelectionOptions {
  open: boolean
  allFiles: MyFile[]
  selectedEmbeddings: MyFile[]
  selectedGraphIds: number[]
  updateSelection: (action: UnknownAction) => void
}

const useGraphSelection = ({
  open,
  allFiles,
  selectedEmbeddings,
  selectedGraphIds,
  updateSelection,
}: UseGraphSelectionOptions) => {
  const dispatch = useAppDispatch()
  const activeConversation = useAppSelector(
    (state) => state.conversation.activeConversation
  )
  const [graphs, setGraphs] = useState<KnowledgeGraphSummary[] | null>(null)

  useEffect(() => {
    if (!open) return
    listGraphsAPI()
      .then(setGraphs)
      .catch(() => {
        setGraphs([])
        toast.error("Couldn't load your knowledge graphs.")
      })
  }, [open])

  // A graph is a set of documents, so picking one ticks its embeddings.
  const graphFiles = useCallback(
    (graph: KnowledgeGraphSummary) => {
      const ids = new Set(graph.fileIds)
      return allFiles.filter(
        (file) =>
          ids.has(file.id) &&
          file.status === FileStatus.PROCESSED &&
          !file.isMedia
      )
    },
    [allFiles]
  )
  // The chat remembers the graph itself: two graphs on the same files differ.
  const selectedGraphs = useMemo(
    () => (graphs ?? []).filter((graph) => selectedGraphIds.includes(graph.id)),
    [graphs, selectedGraphIds]
  )
  const selectedGraphIdSet = useMemo(
    () => new Set(selectedGraphs.map((graph) => graph.id)),
    [selectedGraphs]
  )

  const setRagMode = (mode: RagMode) => {
    if (!activeConversation || activeConversation.ragMode === mode) return
    dispatch(updateRagMode(mode))
    if (activeConversation.isOwner !== false) {
      dispatch(
        updateConversation({
          conversationId: activeConversation.conversationId,
          updates: { ragMode: mode },
        })
      )
    }
  }

  const handleToggleGraph = (graph: KnowledgeGraphSummary) => {
    const members = graphFiles(graph)
    if (members.length === 0) {
      toast.error("This graph's documents are still processing.")
      return
    }
    const wasSelected = selectedGraphIds.includes(graph.id)
    const nextGraphIds = wasSelected
      ? selectedGraphIds.filter((id) => id !== graph.id)
      : [...selectedGraphIds, graph.id]
    // Unpicking a graph keeps the files another picked graph still covers.
    const stillPicked = new Set(
      selectedGraphs
        .filter((item) => item.id !== graph.id)
        .flatMap((item) => item.fileIds)
    )
    const memberIds = new Set(members.map((file) => file.id))
    const others = selectedEmbeddings.filter((file) => !memberIds.has(file.id))
    updateSelection(updateSelectedGraphIds(nextGraphIds))
    updateSelection(
      updateSelectedEmbeddings(
        wasSelected
          ? selectedEmbeddings.filter(
              (file) => !memberIds.has(file.id) || stillPicked.has(file.id)
            )
          : [...others, ...members]
      )
    )
    if (!wasSelected) {
      setRagMode(RagMode.GRAPH)
    } else if (
      nextGraphIds.length === 0 &&
      activeConversation?.ragMode === RagMode.GRAPH
    ) {
      setRagMode(RagMode.ADVANCED)
    }
  }

  return { graphs, selectedGraphs, selectedGraphIdSet, handleToggleGraph }
}

export default useGraphSelection
