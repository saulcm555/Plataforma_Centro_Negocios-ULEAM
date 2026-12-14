import { RouterProvider } from 'react-router'
import { SessionProvider } from '@/auth/SessionProvider'
import { ToastProvider } from '@/ui'
import { router } from './router'

export function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </SessionProvider>
  )
}
