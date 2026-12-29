interface RateLimitOptions {
  interval: number
  uniqueTokenPerInterval: number
}

export function rateLimit({ interval, uniqueTokenPerInterval }: RateLimitOptions) {
  // Login attempts, attachment uploads and inquiry submissions each have their
  // own budget. A successful file upload must not count as a submitted inquiry.
  const records = new Map<string, { count: number; expires: number }>()

  return {
    check(limit: number, token: string) {
      const now = Date.now()
      const record = records.get(token)
      if (record && now < record.expires) {
        if (record.count >= limit) return false
        record.count++
        return true
      }

      // Fixed-duration windows are in insertion/expiry order. Only evict the
      // oldest entry at capacity, preserving the other callers' limits.
      records.delete(token)
      if (records.size >= uniqueTokenPerInterval) {
        const oldest = records.keys().next().value
        if (oldest !== undefined) records.delete(oldest)
      }
      records.set(token, { count: 1, expires: now + interval })
      return true
    },

    remaining(limit: number, token: string) {
      const record = records.get(token)
      if (!record || Date.now() >= record.expires) return limit
      return Math.max(0, limit - record.count)
    },
  }
}
