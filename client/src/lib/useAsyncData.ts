import { useCallback, useEffect, useState } from 'react'
import { errorMessage } from './errors'

export interface AsyncData<T> {
  data: T | null
  error: string | null
  loading: boolean
  reload: () => void
}

interface Settled<T> {
  /** Which loader produced this result — a different loader means the view is out of date. */
  load: () => Promise<T>
  version: number
  data: T | null
  error: string | null
}

/**
 * The client has no data library by design, so this is the whole of it: run one fetch,
 * track loading/error, expose `reload`.
 *
 * Callers pass a `useCallback`-wrapped loader. That gives the hook a real dependency
 * (the loader identity) instead of a list of ad-hoc values, and makes "the filters
 * changed" and "the user asked to reload" the same mechanism.
 */
export function useAsyncData<T>(load: () => Promise<T>): AsyncData<T> {
  const [version, setVersion] = useState(0)
  const [settled, setSettled] = useState<Settled<T> | null>(null)

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  useEffect(() => {
    let active = true

    load().then(
      (data) => {
        // A late response for a previous loader must not overwrite the current one.
        if (!active) return
        setSettled({ load, version, data, error: null })
      },
      (cause: unknown) => {
        if (!active) return
        setSettled({ load, version, data: null, error: errorMessage(cause) })
      },
    )

    return () => {
      active = false
    }
  }, [load, version])

  // Derived during render rather than stored, so the effect never sets state synchronously.
  const current = settled !== null && settled.load === load && settled.version === version

  return {
    // The previous result stays on screen while a new one loads, which avoids flicker.
    data: settled?.data ?? null,
    error: current ? settled.error : null,
    loading: !current,
    reload,
  }
}
