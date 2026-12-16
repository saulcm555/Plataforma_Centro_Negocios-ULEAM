import { useEffect, useState } from 'react'
export function useAhora() {
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const timer = window.setInterval(() => setAhora(new Date()), 60000)
    return () => window.clearInterval(timer)
  }, [])
  return ahora
}
