import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  CART_ACTIONS,
  CART_STORAGE_KEY,
  LEGACY_CART_STORAGE_KEY,
  MAX_CART_LINES,
} from '../constants/cart'
import { cartReducer, emptyCart } from '../reducers/cartReducer'
import { calculateCartSummary } from '../utils/cart.utils'
import {
  claimGuestCart,
  persistGuestCart,
  readGuestCart,
  reconcileGuestStorage,
} from '../utils/cart-storage'
import { cartChanged, mergeCarts, revalidateCart } from '../utils/cart-sync'
import type { CartAction, CartItem, CartState, CartSyncStatus, Product } from '../types'
import { useAuth } from './auth-context'
import { CartContext } from './cart-context'
import { getActiveProductsByIds } from '../services/product.service'

type CartOperation = (items: CartItem[]) => CartItem[]
type PendingWrite = { operation: CartOperation; request?: Promise<CartItem[]> }
type Session = {
  scope: string
  cart: CartState
  status: CartSyncStatus
  error: string | null
  readOnly?: boolean
}
const waiting: Session = { scope: '', cart: emptyCart, status: 'loading', error: null }
const syncError = 'No pudimos sincronizar tu carrito. Reintentá para recuperar los cambios.'

async function productsFor(items: CartItem[]) {
  if (!items.length) return []
  return getActiveProductsByIds(items.map(({ productId }) => productId))
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const uid = auth.status === 'authenticated' ? auth.user.uid : null
  const scope = uid ? 'account:' + uid : auth.status === 'unauthenticated' ? 'guest' : 'pending'
  const [stored, publish] = useReducer((_old: Session, next: Session) => next, waiting)
  const [attempt, retry] = useReducer((value: number) => value + 1, 0)
  const [drawerOpen, showDrawer] = useState(false)
  const [message, setMessage] = useState<{ scope: string; text: string } | null>(null)
  const journal = useRef(new Map<string, PendingWrite>())
  const current = useRef<Session>(waiting)
  const guestDraft = useRef<CartItem[]>()
  const guestRevision = useRef<string | null>(null)
  const observed = useRef<{ epoch: number; items: CartItem[] }>()
  const scopeEpoch = useRef(0)
  const session = stored.scope === scope ? stored : waiting

  const update = useCallback((next: Session) => {
    current.current = next
    publish(next)
  }, [])

  const flush = useCallback(async (owner: string, task: PendingWrite) => {
    if (!task.request) {
      task.request = import('../services/cart.service').then(({ updateCart }) =>
        updateCart(owner, task.operation),
      )
    }
    try {
      const items = await task.request
      if (journal.current.get(owner) === task) journal.current.delete(owner)
      return items
    } catch (error) {
      task.request = undefined
      throw error
    }
  }, [])

  useEffect(() => {
    const epoch = ++scopeEpoch.current
    let active = true
    let unsubscribe: (() => void) | undefined
    const invalidate = () => {
      if (scopeEpoch.current === epoch) scopeEpoch.current++
    }
    function commit(
      cart: CartState,
      status: CartSyncStatus,
      error: string | null = null,
      readOnly = false,
    ) {
      if (active) update({ scope, cart, status, error, readOnly })
    }
    function notify(text: string) {
      if (active) setMessage({ scope, text })
    }
    async function hydrate() {
      commit(emptyCart, 'loading')
      if (scope === 'pending') return
      const savedGuest = readGuestCart()
      const guest = guestDraft.current ? { ...savedGuest, items: guestDraft.current } : savedGuest
      if (!uid) {
        try {
          const items = revalidateCart(guest.items, await productsFor(guest.items))
          if (!active) return
          const changed = cartChanged(guest.items, items)
          if (changed) notify('Actualizamos los precios, cantidades o disponibilidad del carrito.')
          if (guest.raw !== readGuestCart().raw) {
            retry()
            return
          }
          const saved = (!changed && !guestDraft.current) || persistGuestCart(items)
          guestRevision.current = readGuestCart().raw
          guestDraft.current = saved ? undefined : items
          commit(
            { items },
            saved && guest.available ? 'idle' : 'error',
            saved && guest.available
              ? null
              : 'El navegador no permite guardar el carrito de invitado.',
          )
        } catch {
          commit(
            emptyCart,
            'error',
            'No pudimos verificar la disponibilidad del carrito. Podés reintentar.',
            true,
          )
        }
        return
      }

      try {
        const service = await import('../services/cart.service')
        if (!active) return
        const queued = journal.current.get(uid)
        if (queued) {
          try {
            await flush(uid, queued)
          } catch (error) {
            if (!(error instanceof Error) || error.message !== 'cart-write-expired') throw error
            journal.current.delete(uid)
            notify('Venció el reintento anterior. Revisá el carrito antes de repetir el cambio.')
          }
        }
        if (!active) return
        const cloud = (await service.getCart(uid))?.items ?? []
        if (!active) return
        const availableGuest =
          guest.items.length && claimGuestCart(uid, guest.raw) ? guest.items : []
        const candidates = [...cloud, ...availableGuest]
        const products = await productsFor(candidates)
        if (!active) return
        const known = new Set(candidates.map(({ productId }) => productId))
        const verifiedGuest = revalidateCart(availableGuest, products)
        const items = candidates.length
          ? await service.updateCart(uid, (latest) => {
              // Another tab may add a product after this session reads the catalog.
              const verified = latest.flatMap((item) =>
                known.has(item.productId) ? revalidateCart([item], products) : [item],
              )
              const merged = mergeCarts(verified, verifiedGuest)
              return JSON.stringify(merged) === JSON.stringify(latest) ? latest : merged
            })
          : cloud
        if (!active) return
        if (availableGuest.length) {
          const remaining = verifiedGuest.filter(
            ({ productId }) => !items.some((item) => item.productId === productId),
          )
          const reconciled = reconcileGuestStorage(guest.raw, remaining, uid)
          guestDraft.current = reconciled || !remaining.length ? undefined : remaining
          if (remaining.length)
            notify(
              'Algunos productos siguen en tu carrito de invitado porque el carrito de la cuenta está lleno.',
            )
        }
        if (
          cartChanged(cloud, revalidateCart(cloud, products)) ||
          cartChanged(availableGuest, verifiedGuest)
        ) {
          notify('Actualizamos los precios, cantidades o disponibilidad del carrito.')
        }
        commit({ items }, 'idle')
        unsubscribe = service.watchCart(
          uid,
          (latest) => {
            if (!active) return
            observed.current = { epoch, items: latest }
            if (current.current.status === 'idle') commit({ items: latest }, 'idle')
          },
          () => {
            if (current.current.status === 'idle') commit(current.current.cart, 'error', syncError)
          },
        )
      } catch {
        commit({ items: [] }, 'error', syncError)
      }
    }
    void Promise.resolve().then(() => {
      if (active) return hydrate()
    })
    const storageChanged = (event: StorageEvent) => {
      if (
        (!event.key || event.key === CART_STORAGE_KEY || event.key === LEGACY_CART_STORAGE_KEY) &&
        !guestDraft.current
      )
        retry()
    }
    if (scope === 'guest') window.addEventListener('storage', storageChanged)
    return () => {
      active = false
      invalidate()
      unsubscribe?.()
      window.removeEventListener('storage', storageChanged)
    }
  }, [scope, uid, attempt, update, flush])

  const change = useCallback(
    (action: CartAction) => {
      const before = current.current
      if (
        before.scope !== scope ||
        scope === 'pending' ||
        before.readOnly ||
        before.status === 'loading' ||
        before.status === 'syncing' ||
        (uid && before.status === 'error')
      )
        return
      const cart = cartReducer(before.cart, action)
      if (cart === before.cart) {
        if (action.type === CART_ACTIONS.ADD_ITEM) {
          const existing = before.cart.items.some(
            ({ productId }) => productId === action.payload.product.id,
          )
          setMessage({
            scope,
            text:
              !existing && before.cart.items.length >= MAX_CART_LINES
                ? `El carrito admite hasta ${MAX_CART_LINES} productos distintos.`
                : 'No hay stock disponible para esa cantidad.',
          })
        }
        return
      }
      const isAdd = action.type === CART_ACTIONS.ADD_ITEM
      if (!uid) {
        const epoch = scopeEpoch.current
        const save = () => {
          if (scopeEpoch.current !== epoch) return
          const latest = current.current
          if (latest.scope !== scope || latest.readOnly || latest.status === 'loading') return
          if (!guestDraft.current && readGuestCart().raw !== guestRevision.current) {
            retry()
            setMessage({
              scope,
              text: 'Tu carrito cambió en otra pestaña. Revisalo y repetí el cambio.',
            })
            return
          }
          const next = latest === before ? cart : cartReducer(latest.cart, action)
          if (next === latest.cart) return
          const saved = persistGuestCart(next.items)
          if (saved) guestRevision.current = readGuestCart().raw
          guestDraft.current = saved ? undefined : next.items
          update({
            scope,
            cart: next,
            status: saved ? 'idle' : 'error',
            error: saved ? null : 'No pudimos guardar el carrito en este navegador.',
          })
          if (isAdd) setMessage({ scope, text: 'Agregaste un producto al carrito.' })
        }
        if (navigator.locks) {
          void navigator.locks.request(CART_STORAGE_KEY, save).catch(() => {
            if (scopeEpoch.current === epoch)
              setMessage({ scope, text: 'No pudimos guardar el cambio. Volvé a intentar.' })
          })
        } else save()
        return
      }
      const operation: CartOperation = (items) => cartReducer({ items }, action).items
      const task = { operation }
      journal.current.set(uid, task)
      const epoch = scopeEpoch.current
      const beforeObservation = observed.current
      update({ scope, cart, status: 'syncing', error: null })
      void flush(uid, task).then(
        (items) => {
          if (scopeEpoch.current !== epoch) return
          const latest = observed.current
          const currentItems =
            latest?.epoch === epoch && latest !== beforeObservation ? latest.items : items
          update({ scope, cart: { items: currentItems }, status: 'idle', error: null })
          if (isAdd) {
            const accepted = items.some(
              (item) =>
                item.productId === action.payload.product.id &&
                item.quantity >=
                  (cart.items.find(({ productId }) => productId === item.productId)?.quantity ?? 0),
            )
            setMessage({
              scope,
              text: accepted
                ? 'Agregaste un producto al carrito.'
                : 'El carrito cambió en otra sesión. Revisá la cantidad disponible.',
            })
          }
        },
        () => {
          if (scopeEpoch.current === epoch)
            update({ scope, cart, status: 'error', error: syncError })
        },
      )
    },
    [scope, uid, update, flush],
  )

  const summary = useMemo(() => calculateCartSummary(session.cart.items), [session.cart.items])
  const canEdit =
    session.status === 'idle' ||
    (scope === 'guest' && session.status === 'error' && !session.readOnly)
  const value = useMemo(
    () => ({
      items: session.cart.items,
      summary,
      syncStatus: session.status,
      error: session.error,
      canEdit,
      drawerOpen,
      openDrawer: () => showDrawer(true),
      closeDrawer: () => showDrawer(false),
      notice: message?.scope === scope ? message.text : null,
      dismissNotice: () => setMessage(null),
      retry,
      addItem: (product: Product, quantity = 1) =>
        change({ type: CART_ACTIONS.ADD_ITEM, payload: { product, quantity } }),
      removeItem: (productId: string) =>
        change({ type: CART_ACTIONS.REMOVE_ITEM, payload: { productId } }),
      updateQuantity: (productId: string, quantity: number) =>
        change({ type: CART_ACTIONS.UPDATE_QUANTITY, payload: { productId, quantity } }),
      clearCart: () => change({ type: CART_ACTIONS.CLEAR_CART }),
    }),
    [session, summary, drawerOpen, message, scope, change, canEdit],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
