/**
 * Shopping Cart Logic — Mirad Static Store
 * Cart state management with localStorage persistence
 * Supports products and packages with weight/size selection
 * RTL compatible (inherits from layout)
 */

import type { CatalogItem } from "../db/types";

// Cart item type
export type CartItem = {
  id: number
  type: 'product' | 'package'
  name_ar: string
  name_en: string | null
  price: number        // base price
  compare_at_price: number | null  // original price (before discount)
  image_url: string | null
  quantity: number
  weight: number | null  // selected weight (kg) — affects price
  metadata_json: string | null
  // Package-specific
  free_shipping: boolean
}

// Cart state type
export type CartState = {
  items: CartItem[]
  totalBeforeDiscount: number
  discountAmount: number
  totalAfterDiscount: number
  itemCount: number
}

// Initial empty cart
const INITIAL_CART: CartState = {
  items: [],
  totalBeforeDiscount: 0,
  discountAmount: 0,
  totalAfterDiscount: 0,
  itemCount: 0,
}

// Cart storage key
const CART_STORAGE_KEY = 'mirad_cart'

// ============================================================
// Get cart from localStorage (for static export compatibility)
 // ============================================================

function loadCartFromStorage(): CartState {
  if (typeof window === 'undefined') return INITIAL_CART

  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.warn('Failed to load cart from localStorage', e)
  }
  return INITIAL_CART
}

// Save cart to localStorage
function saveCartToStorage(cart: CartState): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart))
  } catch (e) {
    console.warn('Failed to save cart to localStorage', e)
  }
}

// ============================================================
// Cart Actions
// ============================================================

export const cart = (initialState: CartState = INITIAL_CART) => {
  let state = { ...loadCartFromStorage(), ...initialState }
  saveCartToStorage(state)

  return {
    // Get current state
    getState: (): CartState => ({ ...state }),

    // Add item to cart
    addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }): void => {
      const existingIndex = state.items.findIndex(
        (i) => i.id === item.id && i.type === item.type
      )

      const newItem: CartItem = {
        ...item,
        quantity: item.quantity ?? 1,
      }

      if (existingIndex >= 0) {
        // Update existing item quantity
        state = {
          ...state,
          items: state.items.map((i, index) =>
            index === existingIndex
              ? { ...i, quantity: i.quantity + newItem.quantity }
              : i
          ),
        }
      } else {
        // Add new item
        state = {
          ...state,
          items: [...state.items, newItem],
        }
      }
      saveCartToStorage(state)
    },

    // Remove item from cart
    removeItem: (itemId: number, itemType: 'product' | 'package'): void => {
      state = {
        ...state,
        items: state.items.filter(
          (i) => !(i.id === itemId && i.type === itemType)
        ),
      }
      saveCartToStorage(state)
    },

    // Update item quantity
    updateQuantity: (itemId: number, itemType: 'product' | 'package', newQuantity: number): void => {
      if (newQuantity <= 0) {
        removeItem(itemId, itemType)
        return
      }

      state = {
        ...state,
        items: state.items.map((i) =>
          i.id === itemId && i.type === itemType
            ? { ...i, quantity: newQuantity }
            : i
        ),
      }
      saveCartToStorage(state)
    },

    // Select weight for a product (updates price)
    selectWeight: (itemId: number, itemType: 'product' | 'package', weight: number | null): void => {
      state = {
        ...state,
        items: state.items.map((i) =>
          i.id === itemId && i.type === itemType
            ? { ...i, weight }
            : i
        ),
      }
      saveCartToStorage(state)
    },

    // Calculate cart totals
    calculateTotals = (): void => {
      let totalBefore = 0
      let totalAfter = 0
      let discount = 0

      for (const item of state.items) {
        // Get base price (adjusted for weight if product)
        let basePrice = item.price

        // Apply weight-based pricing if needed (could be extended)
        // For now, base price is used

        const itemTotal = basePrice * item.quantity
        totalBefore += itemTotal
      }

      // Apply coupon discount if present (will be set externally)
      discount = state.discountAmount
      totalAfter = totalBefore - discount

      state = {
        ...state,
        totalBeforeDiscount: totalBefore,
        discountAmount: discount,
        totalAfterDiscount: totalAfter,
        itemCount: state.items.reduce((sum, i) => sum + i.quantity, 0),
      }
      saveCartToStorage(state)
    },

    // Apply coupon discount
    applyDiscount: (discount: number): void => {
      state = {
        ...state,
        discountAmount: discount,
      }
      saveCartToStorage(state)
      // Recalculate totals
      cart.calculateTotals()
    },

    // Clear cart
    clearCart: (): void => {
      state = INITIAL_CART
      saveCartToStorage(state)
    },
  }
}

// ============================================================
// Cart Hook (for React components)
// ============================================================

export type UseCartReturn = ReturnType<typeof cart>

/**
 * Use cart hook — provides cart state and actions to React components
 * Usage: const cart = useCart()
 */
export const useCart = (initialState?: CartState): UseCartReturn => {
  const cartInstance = cart(initialState)
  return cartInstance.getState()
}