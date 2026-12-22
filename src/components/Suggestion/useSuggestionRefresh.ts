import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { fetchSuggestions } from '@/redux/asyncThunks/suggestion'
import { useAppDispatch, useAppSelector } from '@/redux/hooks'
import { suggestionsPageEntered } from '@/redux/suggestionSlice'

// Lets a page settle, and groups events that arrive together into one request.
const SETTLE_MS = 600

/** Keeps the suggestions in step with the page and with what happens on it. */
export const useSuggestionRefresh = () => {
  const dispatch = useAppDispatch()
  const { pathname } = useLocation()
  const revision = useAppSelector((state) => state.suggestion.revision)

  useEffect(() => {
    dispatch(suggestionsPageEntered())
  }, [pathname, dispatch])

  useEffect(() => {
    const timer = setTimeout(
      () => dispatch(fetchSuggestions(pathname)),
      SETTLE_MS
    )
    return () => clearTimeout(timer)
  }, [pathname, revision, dispatch])
}
