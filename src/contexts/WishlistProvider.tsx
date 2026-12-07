import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from './auth-context'
import { WishlistContext } from './wishlist-context'
import { WISHLIST_LIMIT, wishlistIds, wishlistReducer } from '../reducers/wishlistReducer'
import {
  claimGuestWishlist,
  clearMergedWishlist,
  readGuestWishlist,
  saveGuestWishlist,
  WISHLIST_KEY,
} from '../utils/wishlist-storage'

type Session = { scope: string; ids: string[]; loading: boolean; error: string | null }
const waiting: Session = { scope: '', ids: [], loading: true, error: null }
const syncError = 'No pudimos sincronizar Mi Bóveda. Reintentá para recuperar la conexión.'

export default function WishlistProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const uid = auth.status === 'authenticated' ? auth.user.uid : null
  const scope = uid ? 'account:' + uid : auth.status === 'unauthenticated' ? 'guest' : 'pending'
  const [session, setSession] = useState(waiting)
  const [attempt, setAttempt] = useState(0)
  const [writeScope, setWriteScope] = useState('')
  const [notice, setNotice] = useState({ scope: '', text: '' })
  const writes = useRef(new Set<string>())
  const activeScope = useRef(scope)
  const data = session.scope === scope ? session : waiting

  useEffect(() => {
    if (!notice.text) return
    const timeout = setTimeout(() => setNotice({ scope: '', text: '' }), 3500)
    return () => clearTimeout(timeout)
  }, [notice])

  useEffect(() => {
    activeScope.current = scope
    let current = true
    let unsubscribe: (() => void) | undefined
    const publish = (ids: string[], error: string | null = null) => {
      if (current) setSession({ scope, ids, error, loading: false })
    }
    const refreshGuest = () => {
      try {
        publish(readGuestWishlist())
      } catch {
        publish([], 'El navegador no permite guardar Mi Bóveda.')
      }
    }
    const storageChanged = (event: StorageEvent) => {
      if (!event.key || event.key === WISHLIST_KEY) refreshGuest()
    }
    if (scope === 'guest') {
      refreshGuest()
      window.addEventListener('storage', storageChanged)
    }
    if (uid) {
      void (async () => {
        let ids: string[] = []
        try {
          const service = await import('../services/wishlist.service')
          ids = await service.readWishlist(uid)
          if (!current) return
          let mergeError: string | null = null
          try {
            const guest = readGuestWishlist()
            if (guest.length && claimGuestWishlist(uid, guest)) {
              if (new Set([...ids, ...guest]).size > WISHLIST_LIMIT) {
                mergeError =
                  'Liberá espacio en Mi Bóveda y reintentá para guardar tus favoritos de invitado.'
              } else {
                await service.saveWishlistItems(uid, guest, true)
                clearMergedWishlist(uid, guest)
                ids = wishlistIds([...ids, ...guest])
              }
            }
          } catch {
            mergeError = syncError
          }
          if (!current) return
          publish(ids, mergeError)
          unsubscribe = service.watchWishlist(
            uid,
            (next) => {
              ids = next
              publish(next, mergeError)
            },
            () => publish(ids, syncError),
          )
        } catch {
          publish(ids, syncError)
        }
      })()
    }
    return () => {
      current = false
      unsubscribe?.()
      window.removeEventListener('storage', storageChanged)
    }
  }, [scope, uid, attempt])

  function toggle(id: string) {
    if (data.loading || writes.current.has(scope)) return
    const saved = !data.ids.includes(id)
    const ids = wishlistReducer(data.ids, { id, saved })
    if (ids === data.ids) {
      setNotice({ scope, text: 'Llegaste al máximo de 60 productos en Mi Bóveda.' })
      return
    }
    const confirm = () =>
      setNotice({ scope, text: saved ? 'Guardado en Mi Bóveda.' : 'Quitado de Mi Bóveda.' })
    if (!uid) {
      try {
        saveGuestWishlist(ids)
        setSession({ scope, ids, loading: false, error: null })
        confirm()
      } catch {
        setSession({
          scope,
          ids,
          loading: false,
          error: 'El navegador no permite guardar Mi Bóveda.',
        })
      }
      return
    }
    writes.current.add(scope)
    setWriteScope(scope)
    void import('../services/wishlist.service')
      .then(({ saveWishlistItems }) => saveWishlistItems(uid, [id], saved))
      .then(() => {
        if (activeScope.current !== scope) return
        setSession((previous) =>
          previous.scope === scope
            ? { ...previous, ids: wishlistReducer(previous.ids, { id, saved }) }
            : previous,
        )
        confirm()
      })
      .catch(() => {
        if (activeScope.current === scope) {
          setSession((previous) => ({ ...previous, error: syncError }))
          setNotice({ scope, text: syncError })
        }
      })
      .finally(() => {
        writes.current.delete(scope)
        setWriteScope((previous) => (previous === scope ? '' : previous))
      })
  }

  return (
    <WishlistContext.Provider
      value={{
        ids: data.ids,
        loading: data.loading,
        busy: writeScope === scope,
        error: data.error,
        notice: notice.scope === scope ? notice.text : null,
        retry: () => setAttempt((value) => value + 1),
        toggle,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}
