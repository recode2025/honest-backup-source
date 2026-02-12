
type RateLimitStore = Map<string, { count: number; expires: number }>;

const globalStore: RateLimitStore = new Map();

interface RateLimitOptions {
  interval: number; // in milliseconds
  uniqueTokenPerInterval: number; // Max number of unique tokens (IPs) to track
}

export function rateLimit(options: RateLimitOptions) {
  const { interval, uniqueTokenPerInterval } = options;

  return {
    check: async (limit: number, token: string) => {
      const now = Date.now();
      const record = globalStore.get(token);

      // Clean up expired entries if map gets too big
      if (globalStore.size > uniqueTokenPerInterval) {
         // Simple cleanup: clear all if too big (for this simple implementation)
         // A better LRU is overkill for now
         globalStore.clear(); 
      }

      if (!record || now > record.expires) {
        globalStore.set(token, {
          count: 1,
          expires: now + interval,
        });
        return true;
      }

      if (record.count >= limit) {
        return false;
      }

      record.count += 1;
      // We don't update expires here to keep the window fixed from the first attempt
      // Or we could slide it. Fixed window is safer for simple brute force protection.
      globalStore.set(token, record);
      
      return true;
    },
    
    // Helper to get remaining attempts
    remaining: (limit: number, token: string) => {
        const record = globalStore.get(token);
        if (!record || Date.now() > record.expires) return limit;
        return Math.max(0, limit - record.count);
    }
  };
}
