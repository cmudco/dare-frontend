import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Box,
  Clock,
  Coins,
  FileText,
  HelpCircle,
  Layers,
  LayoutGrid,
  Search,
  Users,
} from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { AppDispatch, RootState } from '@/redux/store'
import {
  updateSelectedModel,
  setEnsembleDepth,
  setEnsembleChairman,
  toggleEnsembleResponder,
  addEnsembleSeat,
  removeEnsembleSeat,
} from '@/redux/conversationSlice'
import {
  getAvailableModels,
  getAllModels,
} from '@/redux/asyncThunks/conversation'
import { isModelPickerReady } from '@/redux/utils/modelSyncHelpers'
import { PickerModel } from '@/redux/types/conversation'
import { ModelTier, ModelTierColors } from '@/utils/constants/model'
import { getProviderBrand } from '@/utils/providerColors'
import {
  groupModels,
  groupModelsByCost,
  ProviderGroup,
  ModelGroup,
  categorizeEntry,
} from '@/utils/modelGroupingUtils'
import {
  DEPTH_META,
  formatEstimateCost,
  hasCustomBriefs,
  isBenchFull,
} from '@/utils/ensemble'
import { useEnsembleEstimate } from '@/hooks/useEnsembleEstimate'
import { useFeatureFlag } from '@/hooks/useFeatureFlag'

import ModeButton from './ModeButton'
import ModelSkeleton from './ModelSkeleton'
import ProviderSection from './ProviderSection'
import CostSection from './CostSection'
import ModelItem from './ModelItem'
import TypeIcon from './TypeIcon'
import DepthDial from './DepthDial'
import EnsembleBar from './EnsembleBar'
import StackedLogos from './StackedLogos'
import BriefsSection from './BriefsSection'

const Spinner = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns='http://www.w3.org/2000/svg'
    fill='none'
    viewBox='0 0 24 24'
  >
    <circle
      className='opacity-25'
      cx='12'
      cy='12'
      r='10'
      stroke='currentColor'
      strokeWidth='4'
    ></circle>
    <path
      className='opacity-75'
      fill='currentColor'
      d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z'
    ></path>
  </svg>
)

const ModelPicker: React.FC<{ openRequest: number }> = ({ openRequest }) => {
  const dispatch = useDispatch<AppDispatch>()
  const {
    pickerEntries,
    modelCatalogStatus,
    conversationListStatus,
    conversations,
    selectedModel,
    activeConversation,
  } = useSelector((state: RootState) => state.conversation)
  const { ensemble, responders, chairman, active, estimate } =
    useEnsembleEstimate()
  // Off by default: without the flag the picker is the single-model picker
  // it always was, and no ensemble payload can leave the composer.
  const enableEnsemble = useFeatureFlag('enableEnsemble')
  const chairmanId = chairman?.id ?? null
  const handleMakeChairman = (entry: PickerModel) =>
    dispatch(setEnsembleChairman(entry.id))
  const handleChangeSeats = (entry: PickerModel, delta: 1 | -1) =>
    dispatch((delta > 0 ? addEnsembleSeat : removeEnsembleSeat)(entry.id))
  const multi = enableEnsemble && ensemble.depth !== 'single'
  const { id: routeConversationId } = useParams<{ id: string }>()
  const loading = modelCatalogStatus === 'pending'
  const [open, setOpen] = useState(false)
  const promptedConversation = useRef<string | null>(null)
  const conversationKey = activeConversation?.conversationId ?? 'draft'
  const readyToPrompt = isModelPickerReady({
    conversationListStatus,
    modelCatalogStatus,
    routeConversationId,
    activeConversationId: activeConversation?.conversationId,
    conversationCount: conversations.length,
  })

  useEffect(() => {
    if (!readyToPrompt || promptedConversation.current === conversationKey)
      return
    promptedConversation.current = conversationKey
    setOpen(selectedModel === null)
  }, [readyToPrompt, conversationKey, selectedModel])

  useEffect(() => {
    if (selectedModel !== null) setOpen(false)
  }, [selectedModel])

  useEffect(() => {
    if (openRequest > 0) setOpen(true)
  }, [openRequest])

  // Bench: who answers. Briefs: what each seat is told.
  const [view, setView] = useState<'bench' | 'briefs'>('bench')
  const showBriefs = multi && view === 'briefs'
  const customBriefs = hasCustomBriefs(ensemble.briefs)
  const [searchQuery, setSearchQuery] = useState('')
  const [groupingMode, setGroupingMode] = useState<
    'provider' | 'cost' | 'all' | 'latest'
  >('provider')
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {}
  )

  useEffect(() => {
    dispatch(getAllModels())
    dispatch(getAvailableModels())
  }, [dispatch])

  // Bench mode toggles membership; single mode picks one and closes.
  const selectedIds = useMemo(
    () =>
      multi ? ensemble.responderIds : selectedModel ? [selectedModel] : [],
    [multi, ensemble.responderIds, selectedModel]
  )

  // Open only the groups holding a selection when the catalog or the view
  // changes. The selection is read through a ref so toggling a responder
  // does not snap the accordion state.
  const selectedIdsRef = useRef(selectedIds)
  selectedIdsRef.current = selectedIds
  useEffect(() => {
    if (pickerEntries.length > 0) {
      const initial: Record<string, boolean> = {}
      pickerEntries
        .filter((e) => selectedIdsRef.current.includes(e.id))
        .forEach((entry) => {
          if (groupingMode === 'provider') {
            initial[entry.provider] = true
          } else if (groupingMode === 'cost') {
            initial[categorizeEntry(entry)] = true
          }
        })
      setExpandedGroups(initial)
    }
  }, [pickerEntries, groupingMode, selectedModel, multi])

  const handleModelSelect = (entry: PickerModel) => {
    if (multi) {
      if (entry.id.startsWith('litellm:')) return
      dispatch(toggleEnsembleResponder(entry.id))
      return
    }
    dispatch(updateSelectedModel(entry.id))
    setOpen(false)
  }

  const filteredEntries = useMemo(() => {
    if (!searchQuery) return pickerEntries
    const query = searchQuery.toLowerCase()
    return pickerEntries.filter(
      (e) =>
        e.name.toLowerCase().includes(query) ||
        e.provider.toLowerCase().includes(query) ||
        (e.description !== null && e.description.toLowerCase().includes(query))
    )
  }, [pickerEntries, searchQuery])

  const groupedData = useMemo(() => {
    switch (groupingMode) {
      case 'provider':
        return groupModels(filteredEntries)
      case 'cost':
        return groupModelsByCost(filteredEntries)
      case 'all':
        return filteredEntries
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
      case 'latest':
        // Newer DB-backed LLMs (higher pk) first; LiteLLM entries (whose id
        // doesn't parse to int) sort to the end with -Infinity.
        return filteredEntries.slice().sort((a, b) => {
          const aId = Number.isNaN(Number(a.id)) ? -Infinity : Number(a.id)
          const bId = Number.isNaN(Number(b.id)) ? -Infinity : Number(b.id)
          return bId - aId
        })
      default:
        return filteredEntries
    }
  }, [filteredEntries, groupingMode])

  const toggleGroup = (key: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
  }

  const selectedEntry = pickerEntries.find((e) => e.id === selectedModel)
  const selectedBrand = selectedEntry
    ? getProviderBrand(selectedEntry.provider)
    : null
  const selectedTierColors = selectedEntry?.tier
    ? ModelTierColors[selectedEntry.tier as ModelTier]
    : null

  const triggerTone = multi
    ? active
      ? 'border-primary/30 bg-primary/10 text-primary'
      : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
    : selectedTierColors
      ? `${selectedTierColors.border} border shadow-xs`
      : 'border border-transparent'

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <motion.button
          data-tour='model-picker'
          layout
          whileTap={{ scale: 0.98 }}
          className={`group flex h-9 max-w-full min-w-0 items-center gap-2 rounded-full border px-3 font-medium transition-all focus:ring-2 focus:ring-offset-1 focus:ring-offset-background focus:outline-hidden sm:px-4 ${open ? 'ring-2 ring-primary' : ''} ${multi ? '' : open ? 'bg-accent/50' : 'bg-accent/30 hover:bg-accent/60'} ${triggerTone}`}
        >
          {multi ? (
            <>
              <StackedLogos entries={responders} max={3} />
              <span className='text-sm whitespace-nowrap'>
                {DEPTH_META[ensemble.depth].label}
                {' · '}
                {responders.length}
              </span>
              {active && (
                <span className='hidden text-xs whitespace-nowrap tabular-nums opacity-70 lg:inline'>
                  {formatEstimateCost(estimate.costUsd)}
                </span>
              )}
            </>
          ) : (
            <>
              {selectedBrand?.logo ? (
                <img
                  src={selectedBrand.logo}
                  alt={selectedBrand.name}
                  className='h-4 w-4 object-contain'
                />
              ) : (
                <TypeIcon
                  type={
                    selectedEntry ? categorizeEntry(selectedEntry) : 'Premium'
                  }
                  className={`h-4 w-4 ${selectedTierColors ? selectedTierColors.icon : 'text-muted-foreground transition-colors group-hover:text-foreground'}`}
                />
              )}
              <span
                className={`max-w-[110px] truncate text-sm transition-colors sm:max-w-[140px] ${selectedTierColors ? selectedTierColors.text : 'text-muted-foreground group-hover:text-foreground'}`}
              >
                {selectedEntry ? selectedEntry.name : 'Select Model'}
              </span>
            </>
          )}
        </motion.button>
      </PopoverTrigger>

      <PopoverContent
        align='start'
        sideOffset={8}
        className='w-[min(500px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-border bg-popover/90 p-0 shadow-2xl backdrop-blur-xl'
      >
        <motion.div layout className='flex h-full max-h-[85vh] flex-col'>
          {/* Header & Modes */}
          <div className='flex-none p-4 pb-2'>
            <div className='mb-3 flex items-center justify-between'>
              <h2 className='text-xl font-bold tracking-tight text-foreground'>
                Models
              </h2>

              <div className='flex items-center gap-1 rounded-lg bg-accent/40 p-1'>
                <ModeButton
                  active={groupingMode === 'provider'}
                  onClick={() => setGroupingMode('provider')}
                  icon={Layers}
                  label='Provider'
                />
                <ModeButton
                  active={groupingMode === 'cost'}
                  onClick={() => setGroupingMode('cost')}
                  icon={Coins}
                  label='Cost'
                />
                <ModeButton
                  active={groupingMode === 'all'}
                  onClick={() => setGroupingMode('all')}
                  icon={LayoutGrid}
                  label='All'
                />
                <ModeButton
                  active={groupingMode === 'latest'}
                  onClick={() => setGroupingMode('latest')}
                  icon={Clock}
                  label='Latest'
                />
              </div>
            </div>

            {enableEnsemble && (
              <div className='mb-3'>
                <DepthDial
                  value={ensemble.depth}
                  onChange={(depth) => dispatch(setEnsembleDepth(depth))}
                />
              </div>
            )}

            {multi && (
              <div
                role='tablist'
                aria-label='Panel setup'
                className='mb-3 flex items-center gap-1 rounded-lg bg-accent/40 p-1'
              >
                <ModeButton
                  active={view === 'bench'}
                  onClick={() => setView('bench')}
                  icon={Users}
                  label='Bench'
                />
                <ModeButton
                  active={view === 'briefs'}
                  onClick={() => setView('briefs')}
                  icon={FileText}
                  label={customBriefs ? 'Briefs · custom' : 'Briefs'}
                />
              </div>
            )}

            {!showBriefs && (
              <div className='relative'>
                <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
                <Input
                  placeholder='Search models or providers...'
                  className='h-10 border-none bg-accent/40 pl-10 focus-visible:ring-1 focus-visible:ring-ring'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            )}
          </div>

          {/* Dynamic Content */}
          <div className='custom-scrollbar min-h-[300px] flex-1 overflow-y-auto px-2 pt-2 pb-4'>
            {showBriefs ? (
              <BriefsSection />
            ) : loading && pickerEntries.length === 0 ? (
              <ModelSkeleton />
            ) : filteredEntries.length === 0 ? (
              <div className='flex flex-col items-center justify-center py-10 text-center text-muted-foreground'>
                <Box className='mb-2 h-10 w-10 opacity-20' />
                <p className='text-sm font-medium'>No models found</p>
              </div>
            ) : (
              <AnimatePresence mode='wait'>
                <motion.div
                  key={groupingMode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className='space-y-4 px-2'
                >
                  {groupingMode === 'provider' &&
                    (groupedData as ProviderGroup[]).map((pg) => (
                      <ProviderSection
                        key={pg.provider}
                        providerGroup={pg}
                        isExpanded={!!expandedGroups[pg.provider]}
                        onToggle={() => toggleGroup(pg.provider)}
                        selectedIds={selectedIds}
                        onSelect={handleModelSelect}
                        multi={multi}
                        chairmanId={chairmanId}
                        onMakeChairman={handleMakeChairman}
                        onChangeSeats={handleChangeSeats}
                      />
                    ))}

                  {groupingMode === 'cost' &&
                    (groupedData as ModelGroup[]).map((cg) => (
                      <CostSection
                        key={cg.type}
                        group={cg}
                        isExpanded={!!expandedGroups[cg.type]}
                        onToggle={() => toggleGroup(cg.type)}
                        selectedIds={selectedIds}
                        onSelect={handleModelSelect}
                        multi={multi}
                        chairmanId={chairmanId}
                        onMakeChairman={handleMakeChairman}
                        onChangeSeats={handleChangeSeats}
                      />
                    ))}

                  {(groupingMode === 'all' || groupingMode === 'latest') && (
                    <div className='grid grid-cols-1 gap-1'>
                      {(groupedData as PickerModel[]).map((entry) => (
                        <ModelItem
                          key={entry.id}
                          entry={entry}
                          isSelected={selectedIds.includes(entry.id)}
                          onClick={() => handleModelSelect(entry)}
                          showProvider
                          multi={multi}
                          isChairman={entry.id === chairmanId}
                          onMakeChairman={() => handleMakeChairman(entry)}
                          seats={
                            selectedIds.filter((id) => id === entry.id).length
                          }
                          benchFull={multi && isBenchFull(selectedIds)}
                          onChangeSeats={(delta) =>
                            handleChangeSeats(entry, delta)
                          }
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            )}
            {loading && pickerEntries.length > 0 && (
              <div className='absolute top-2 right-2 rounded-full border border-accent/20 bg-background/50 p-1 shadow-xs backdrop-blur-xs'>
                <Spinner className='h-3 w-3 animate-spin text-primary' />
              </div>
            )}
          </div>

          {/* Footer Area */}
          {multi ? (
            <EnsembleBar onDone={() => setOpen(false)} />
          ) : (
            <div className='flex-none border-t border-accent/20 bg-accent/10 p-2 backdrop-blur-md'>
              <Link
                to='/help'
                className='group flex w-full items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent/30 hover:text-foreground'
              >
                <HelpCircle className='h-3.5 w-3.5 transition-transform group-hover:scale-110' />
                <span>Model Documentation</span>
              </Link>
            </div>
          )}
        </motion.div>
      </PopoverContent>
    </Popover>
  )
}

export default ModelPicker
