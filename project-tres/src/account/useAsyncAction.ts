import { useCallback, useState } from 'react'
import { errorMessage } from './errors'

/** Runs an async form action and tracks its pending state and user-facing error text. */
export function useAsyncAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const run = useCallback(async (action: () => Promise<void>) => {
    setPending(true)
    setError(null)
    try {
      await action()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setPending(false)
    }
  }, [])
  return { pending, error, setError, run }
}
