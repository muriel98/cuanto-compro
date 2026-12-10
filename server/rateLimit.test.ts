import { describe, expect, it } from 'vitest'
import { createRateLimiter } from './rateLimit'

describe('createRateLimiter', () => {
  it('allows up to the limit and then blocks', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: () => 0 })
    expect([1, 2, 3].map(() => limiter.take('a').allowed)).toEqual([true, true, true])
    expect(limiter.take('a')).toEqual({ allowed: false, retryAfterSeconds: 1 })
  })

  it('counts each key separately', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 })
    expect(limiter.take('a').allowed).toBe(true)
    expect(limiter.take('b').allowed).toBe(true)
    expect(limiter.take('a').allowed).toBe(false)
  })

  it('opens a new window once the previous one expires', () => {
    let time = 0
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => time })
    expect(limiter.take('a').allowed).toBe(true)
    time = 999
    expect(limiter.take('a').allowed).toBe(false)
    time = 1000
    expect(limiter.take('a').allowed).toBe(true)
  })
})
