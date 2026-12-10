export interface RateLimitResult {
  allowed: boolean
  retryAfterSeconds: number
}

export interface RateLimiter {
  take(key: string): RateLimitResult
}

interface Options {
  limit: number
  windowMs: number
  now?: () => number
}

export function createRateLimiter({ limit, windowMs, now = Date.now }: Options): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>()

  return {
    take(key) {
      const current = now()
      for (const [bucketKey, bucket] of buckets) {
        if (bucket.resetAt <= current) buckets.delete(bucketKey)
      }

      const bucket = buckets.get(key)
      if (!bucket) {
        buckets.set(key, { count: 1, resetAt: current + windowMs })
        return { allowed: true, retryAfterSeconds: 0 }
      }
      if (bucket.count >= limit) {
        return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - current) / 1000) }
      }
      bucket.count += 1
      return { allowed: true, retryAfterSeconds: 0 }
    },
  }
}
