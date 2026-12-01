import { describe, expectTypeOf, it } from 'vitest'

import type {
  EntityId,
  Currency,
  BaseEntity,
  ProductImage,
  Product,
  ProductCategory,
  ComicProduct,
  CollectibleProduct,
  MerchandisingProduct,
  ComicSubcategory,
  CollectibleSubcategory,
  MerchandisingSubcategory,
  ComicSpecifications,
  CollectibleSpecifications,
  MerchandisingSpecifications,
  UserRole,
  UserProfile,
  UpdateUserProfileInput,
  AuthState,
  AuthActions,
  AuthContextValue,
  LoginInput,
  CartItem,
  CartAction,
  CartSummary,
  CartContextValue,
  PersistedGuestCart,
  CheckoutStep,
  CheckoutTotals,
  PaymentMethod,
  PaymentDetails,
  ShippingMethod,
  ShippingAddress,
  CreateOrderInput,
  CheckoutItemInput,
  CheckoutSubmissionState,
  Order,
  OrderStatus,
  OrderItem,
  OrderStatusHistoryEntry,
  UpdateOrderStatusInput,
} from '../../types'

describe('Common type contracts', () => {
  it('defines entity identifiers as strings', () => {
    expectTypeOf<EntityId>().toEqualTypeOf<string>()
  })

  it('restricts currency to Argentine pesos', () => {
    expectTypeOf<Currency>().toEqualTypeOf<'ARS'>()
  })

  it('defines entity identifiers and timestamps', () => {
    expectTypeOf<BaseEntity['id']>().toEqualTypeOf<EntityId>()
    expectTypeOf<BaseEntity['createdAt']>().toEqualTypeOf<Date>()
    expectTypeOf<BaseEntity['updatedAt']>().toEqualTypeOf<Date>()
  })

  it('defines the product image contract', () => {
    expectTypeOf<ProductImage['url']>().toEqualTypeOf<string>()
    expectTypeOf<ProductImage['alt']>().toEqualTypeOf<string>()
    expectTypeOf<ProductImage['storageKey']>().toEqualTypeOf<string | undefined>()
  })
})

describe('Product type contracts', () => {
  it('restricts products to the supported categories', () => {
    expectTypeOf<ProductCategory>().toEqualTypeOf<'comics' | 'collectibles' | 'merchandising'>()
  })

  it('defines Product as a discriminated union', () => {
    expectTypeOf<Product>().toEqualTypeOf<
      ComicProduct | CollectibleProduct | MerchandisingProduct
    >()
  })

  it('associates comics with comic subcategories and specifications', () => {
    expectTypeOf<ComicProduct['category']>().toEqualTypeOf<'comics'>()

    expectTypeOf<ComicProduct['subcategory']>().toEqualTypeOf<ComicSubcategory>()

    expectTypeOf<ComicProduct['specifications']>().toEqualTypeOf<ComicSpecifications>()
  })

  it('associates collectibles with their corresponding contracts', () => {
    expectTypeOf<CollectibleProduct['category']>().toEqualTypeOf<'collectibles'>()

    expectTypeOf<CollectibleProduct['subcategory']>().toEqualTypeOf<CollectibleSubcategory>()

    expectTypeOf<CollectibleProduct['specifications']>().toEqualTypeOf<CollectibleSpecifications>()
  })

  it('associates merchandising with its corresponding contracts', () => {
    expectTypeOf<MerchandisingProduct['category']>().toEqualTypeOf<'merchandising'>()

    expectTypeOf<MerchandisingProduct['subcategory']>().toEqualTypeOf<MerchandisingSubcategory>()

    expectTypeOf<
      MerchandisingProduct['specifications']
    >().toEqualTypeOf<MerchandisingSpecifications>()
  })

  it('rejects incompatible product subcategories', () => {
    expectTypeOf<'action-figures'>().not.toMatchTypeOf<ComicSubcategory>()

    expectTypeOf<'manga'>().not.toMatchTypeOf<CollectibleSubcategory>()

    expectTypeOf<'omnibus'>().not.toMatchTypeOf<MerchandisingSubcategory>()
  })

  it('defines shared product properties', () => {
    expectTypeOf<Product['priceInCents']>().toEqualTypeOf<number>()
    expectTypeOf<Product['stock']>().toEqualTypeOf<number>()
    expectTypeOf<Product['currency']>().toEqualTypeOf<Currency>()
    expectTypeOf<Product['active']>().toEqualTypeOf<boolean>()
    expectTypeOf<Product['nameNormalized']>().toEqualTypeOf<string>()
  })
})

describe('User type contracts', () => {
  it('restricts user roles to customer and admin', () => {
    expectTypeOf<UserRole>().toEqualTypeOf<'customer' | 'admin'>()
  })

  it('does not define guest as an authenticated user role', () => {
    expectTypeOf<'guest'>().not.toMatchTypeOf<UserRole>()
  })

  it('defines user profile identity and role', () => {
    expectTypeOf<UserProfile['uid']>().toEqualTypeOf<EntityId>()
    expectTypeOf<UserProfile['email']>().toEqualTypeOf<string>()
    expectTypeOf<UserProfile['role']>().toEqualTypeOf<UserRole>()

    expectTypeOf<UserProfile['photoURL']>().toEqualTypeOf<string | null>()
  })

  it('restricts the editable user profile properties', () => {
    expectTypeOf<keyof UpdateUserProfileInput>().toEqualTypeOf<'displayName' | 'photoURL'>()

    expectTypeOf<'role'>().not.toMatchTypeOf<keyof UpdateUserProfileInput>()

    expectTypeOf<'uid'>().not.toMatchTypeOf<keyof UpdateUserProfileInput>()
  })
})

describe('Auth type contracts', () => {
  it('defines the supported authentication states', () => {
    expectTypeOf<AuthState['status']>().toEqualTypeOf<
      'loading' | 'unauthenticated' | 'authenticated' | 'error'
    >()
  })

  it('requires a user profile in the authenticated state', () => {
    type AuthenticatedState = Extract<AuthState, { status: 'authenticated' }>

    expectTypeOf<AuthenticatedState['user']>().toEqualTypeOf<UserProfile>()

    expectTypeOf<AuthenticatedState['error']>().toEqualTypeOf<null>()
  })

  it('does not expose a user in unauthenticated or loading states', () => {
    type UnauthenticatedState = Extract<AuthState, { status: 'unauthenticated' }>

    type LoadingState = Extract<AuthState, { status: 'loading' }>

    expectTypeOf<UnauthenticatedState['user']>().toEqualTypeOf<null>()
    expectTypeOf<LoadingState['user']>().toEqualTypeOf<null>()
  })

  it('defines the login action contract', () => {
    expectTypeOf<AuthActions['login']>().toEqualTypeOf<(input: LoginInput) => Promise<void>>()
  })

  it('combines authentication state and actions in the context', () => {
    expectTypeOf<AuthContextValue>().toMatchTypeOf<AuthState>()
    expectTypeOf<AuthContextValue>().toMatchTypeOf<AuthActions>()
  })
})

describe('Cart type contracts', () => {
  it('defines the supported cart reducer actions', () => {
    expectTypeOf<CartAction['type']>().toEqualTypeOf<
      'ADD_ITEM' | 'REMOVE_ITEM' | 'UPDATE_QUANTITY' | 'CLEAR_CART' | 'SET_ITEMS'
    >()
  })

  it('requires a product and quantity when adding an item', () => {
    type AddItemAction = Extract<CartAction, { type: 'ADD_ITEM' }>

    expectTypeOf<AddItemAction['payload']>().toEqualTypeOf<{
      product: Product
      quantity: number
    }>()
  })

  it('defines the persisted guest cart contract', () => {
    expectTypeOf<PersistedGuestCart['version']>().toEqualTypeOf<1>()

    expectTypeOf<PersistedGuestCart['items']>().toEqualTypeOf<CartItem[]>()

    expectTypeOf<PersistedGuestCart['updatedAt']>().toEqualTypeOf<string>()
  })

  it('defines cart summary amounts and quantities', () => {
    expectTypeOf<CartSummary['totalItems']>().toEqualTypeOf<number>()

    expectTypeOf<CartSummary['distinctItems']>().toEqualTypeOf<number>()

    expectTypeOf<CartSummary['subtotalInCents']>().toEqualTypeOf<number>()

    expectTypeOf<CartSummary['currency']>().toEqualTypeOf<Currency>()
  })

  it('defines the cart context contract', () => {
    expectTypeOf<CartContextValue['items']>().toEqualTypeOf<CartItem[]>()

    expectTypeOf<CartContextValue['summary']>().toEqualTypeOf<CartSummary>()

    expectTypeOf<CartContextValue['syncStatus']>().toEqualTypeOf<
      'idle' | 'loading' | 'syncing' | 'error'
    >()
  })
})

describe('Checkout type contracts', () => {
  it('defines the supported checkout steps', () => {
    expectTypeOf<CheckoutStep>().toEqualTypeOf<'shipping' | 'payment' | 'review'>()
  })

  it('defines the supported payment methods', () => {
    expectTypeOf<PaymentMethod>().toEqualTypeOf<
      'credit-card' | 'debit-card' | 'mercado-pago' | 'bank-transfer'
    >()
  })

  it('restricts payment details to simulated payments', () => {
    expectTypeOf<PaymentDetails['simulated']>().toEqualTypeOf<true>()

    expectTypeOf<false>().not.toMatchTypeOf<PaymentDetails['simulated']>()
  })

  it('restricts shipping methods and country', () => {
    expectTypeOf<ShippingMethod>().toEqualTypeOf<'standard' | 'express'>()

    expectTypeOf<ShippingAddress['country']>().toEqualTypeOf<'AR'>()
  })

  it('restricts the order creation input to permitted fields', () => {
    expectTypeOf<keyof CreateOrderInput>().toEqualTypeOf<
      'checkoutId' | 'items' | 'shipping' | 'payment'
    >()

    expectTypeOf<keyof CheckoutItemInput>().toEqualTypeOf<'productId' | 'quantity'>()

    expectTypeOf<'totalInCents'>().not.toMatchTypeOf<keyof CreateOrderInput>()

    expectTypeOf<'userId'>().not.toMatchTypeOf<keyof CreateOrderInput>()

    expectTypeOf<'status'>().not.toMatchTypeOf<keyof CreateOrderInput>()
  })

  it('defines checkout submission states and success data', () => {
    expectTypeOf<CheckoutSubmissionState['status']>().toEqualTypeOf<
      'idle' | 'submitting' | 'success' | 'error'
    >()

    type SuccessState = Extract<CheckoutSubmissionState, { status: 'success' }>

    expectTypeOf<SuccessState['orderId']>().toEqualTypeOf<EntityId>()
  })
})

describe('Order type contracts', () => {
  it('defines the supported order statuses', () => {
    expectTypeOf<OrderStatus>().toEqualTypeOf<
      'pending' | 'processing' | 'completed' | 'cancelled'
    >()
  })

  it('includes entity properties and checkout totals in orders', () => {
    expectTypeOf<Order>().toMatchTypeOf<BaseEntity>()
    expectTypeOf<Order>().toMatchTypeOf<CheckoutTotals>()
  })

  it('defines order item snapshots', () => {
    expectTypeOf<Order['items']>().toEqualTypeOf<OrderItem[]>()

    expectTypeOf<OrderItem['productId']>().toEqualTypeOf<EntityId>()
    expectTypeOf<OrderItem['unitPriceInCents']>().toEqualTypeOf<number>()
    expectTypeOf<OrderItem['quantity']>().toEqualTypeOf<number>()
    expectTypeOf<OrderItem['subtotalInCents']>().toEqualTypeOf<number>()
  })

  it('defines the order status history contract', () => {
    expectTypeOf<Order['statusHistory']>().toEqualTypeOf<OrderStatusHistoryEntry[]>()

    expectTypeOf<OrderStatusHistoryEntry['status']>().toEqualTypeOf<OrderStatus>()

    expectTypeOf<OrderStatusHistoryEntry['changedAt']>().toEqualTypeOf<Date>()

    expectTypeOf<OrderStatusHistoryEntry['changedBy']>().toEqualTypeOf<EntityId>()
  })

  it('restricts order status update inputs', () => {
    expectTypeOf<keyof UpdateOrderStatusInput>().toEqualTypeOf<'orderId' | 'status'>()

    expectTypeOf<UpdateOrderStatusInput['status']>().toEqualTypeOf<OrderStatus>()
  })
})
