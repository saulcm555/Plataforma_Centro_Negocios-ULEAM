import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'info' | 'warning' | 'danger'

export interface ToastInput {
  tone?: ToastTone
  title: string
  message?: string
  /** Milisegundos antes de ocultarse. Por defecto 5000. Usa 0 para que no se oculte solo. */
  duration?: number
}

export interface ToastContextValue {
  showToast: (toast: ToastInput) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)

/** Muestra mensajes breves de confirmación: `const { showToast } = useToast()`. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast debe usarse dentro de <ToastProvider>.')
  }
  return context
}
