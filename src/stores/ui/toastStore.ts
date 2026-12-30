import { create } from 'zustand'

export type ToastType = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  type: ToastType
  message: string
  title?: string
  /** Page of the app, or web address, the toast is about. */
  link?: string
  /** The step only the user can take at `link`, as its button says it. */
  actionLabel?: string
  /** Percent done, for a job that is still running. */
  progress?: number
  /** The bell entry this toast shows; it stays there when the toast goes. */
  notificationId?: number
  duration?: number
}

/** What needs the user comes as a card; what went well shows in the island. */
export const needsCard = ({ type, actionLabel }: ToastItem) =>
  type === 'error' || actionLabel !== undefined

interface ToastState {
  toasts: ToastItem[]
  /** A toast with a known id takes that toast's place. */
  addToast: (toast: Omit<ToastItem, 'id'> & { id?: string }) => void
  removeToast: (id: string) => void
  clear: () => void
}

let counter = 0
const genId = () => `${Date.now()}_${counter++}`

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: ({ id = genId(), ...toast }) =>
    set(({ toasts }) => {
      const added = { ...toast, id }
      return {
        toasts: toasts.some((item) => item.id === id)
          ? toasts.map((item) => (item.id === id ? added : item))
          : [...toasts, added],
      }
    }),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clear: () => set({ toasts: [] }),
}))
