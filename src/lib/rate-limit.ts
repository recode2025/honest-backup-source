export function rateLimit({ interval, uniqueTokenPerInterval }: { interval: number; uniqueTokenPerInterval: number }) {
  const buckets = new Map<string, { count: number; expires: number }>()
  return {
    check(limit: number, key: string) {
      const now = Date.now()
      const current = buckets.get(key)
      if (current && now < current.expires) {
        if (current.count >= limit) return false
        current.count++
        return true
      }
      if (buckets.size >= uniqueTokenPerInterval) {
        for (const [k, value] of buckets) if (value.expires <= now) buckets.delete(k)
        if (buckets.size >= uniqueTokenPerInterval) return false
      }
      buckets.set(key, { count: 1, expires: now + interval })
      return true
    },
  }
}
