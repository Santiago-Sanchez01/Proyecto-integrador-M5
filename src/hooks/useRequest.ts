import { useEffect, useReducer, useState } from 'react'

type RequestState<T> =
  { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: unknown }

export function createRequestCache<T>() {
  const pending = new Map<string, Promise<T>>()
  return (key: string, request: () => Promise<T>) => {
    const existing = pending.get(key)
    if (existing) return existing
    let timer: ReturnType<typeof setTimeout>
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Catalog request timed out')), 15000)
    })
    const next = Promise.race([Promise.resolve().then(request), deadline])
    pending.set(key, next)
    const remove = () => {
      clearTimeout(timer)
      if (pending.get(key) === next) pending.delete(key)
    }
    void next.then(remove, remove)
    return next
  }
}

export function useRequest<T>(key: string, request: (key: string) => Promise<T>) {
  const [attempt, retry] = useReducer((value: number) => value + 1, 0)
  const [result, setResult] = useState<{ key: string; attempt: number; state: RequestState<T> }>()
  useEffect(() => {
    let active = true
    const set = (state: RequestState<T>) => {
      if (active) setResult({ key, attempt, state })
    }
    void request(key).then(
      (data) => set({ status: 'ready', data }),
      (error: unknown) => set({ status: 'error', error }),
    )
    return () => {
      active = false
    }
  }, [key, attempt, request])
  const state: RequestState<T> =
    result?.key === key && result.attempt === attempt ? result.state : { status: 'loading' }
  return { state, retry }
}
