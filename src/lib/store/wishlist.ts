"use client"

import { useCallback, useEffect, useState } from "react"

const STORAGE_KEY = "mirad_wishlist_ids_v1"
const EVENT_NAME = "mirad:wishlist-changed"

export function getWishlistIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed)
      ? parsed
          .filter((id): id is string | number => typeof id === "string" || typeof id === "number")
          .map((id) => String(id))
      : []
  } catch {
    return []
  }
}

export function toggleWishlistId(id: string | number): string[] {
  const normalized = String(id)
  const current = new Set(getWishlistIds())
  if (current.has(normalized)) current.delete(normalized)
  else current.add(normalized)
  const next = Array.from(current)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: next }))
  } catch {
    // ignore storage errors
  }
  return next
}

export function useWishlist() {
  const [ids, setIds] = useState<string[]>([])

  useEffect(() => {
    setIds(getWishlistIds())
    const sync = () => setIds(getWishlistIds())
    window.addEventListener(EVENT_NAME, sync)
    window.addEventListener("storage", sync)
    return () => {
      window.removeEventListener(EVENT_NAME, sync)
      window.removeEventListener("storage", sync)
    }
  }, [])

  const toggle = useCallback((id: string | number) => {
    setIds(toggleWishlistId(id))
  }, [])

  const has = useCallback((id: string | number) => ids.includes(String(id)), [ids])

  return { ids, toggle, has, count: ids.length }
}
