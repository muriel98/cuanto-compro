import { useSyncExternalStore } from 'react'

const STORAGE_KEY = 'cuanto-compro.access'

export type AccessStatus = 'none' | 'checking' | 'active'

export interface AccessState {
  code: string | null
  status: AccessStatus
}

function readStored(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeStored(code: string | null): void {
  try {
    if (code === null) sessionStorage.removeItem(STORAGE_KEY)
    else sessionStorage.setItem(STORAGE_KEY, code)
  } catch {
    // Storage can be unavailable (private mode); the code then lives only in memory.
  }
}

const storedCode = readStored()
let state: AccessState = { code: storedCode, status: storedCode ? 'checking' : 'none' }
const listeners = new Set<() => void>()

function update(next: AccessState): void {
  if (next.code === state.code && next.status === state.status) return
  state = next
  listeners.forEach((listener) => listener())
}

export const getAccessState = (): AccessState => state
export const getAccessCode = (): string | null => state.code

export function setAccessCode(code: string, status: AccessStatus = 'checking'): void {
  writeStored(code)
  update({ code, status })
}

export function markAccessActive(): void {
  if (state.code) update({ code: state.code, status: 'active' })
}

export function clearAccessCode(): void {
  writeStored(null)
  update({ code: null, status: 'none' })
}

export function useAccessState(): AccessState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    getAccessState,
  )
}

export function extractCodeFromUrl(href: string): { code: string | null; cleaned: string } {
  const url = new URL(href)
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const code = url.searchParams.get('code') ?? hash.get('code')
  url.searchParams.delete('code')
  if (hash.has('code')) {
    hash.delete('code')
    url.hash = hash.toString()
  }
  return { code: code?.trim() || null, cleaned: `${url.pathname}${url.search}${url.hash}` }
}

export function captureCodeFromUrl(): void {
  const { code, cleaned } = extractCodeFromUrl(window.location.href)
  if (cleaned !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    window.history.replaceState(window.history.state, '', cleaned)
  }
  if (code) setAccessCode(code)
}
