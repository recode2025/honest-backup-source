import { prisma } from '@/lib/prisma';

// In-memory cache for site config to avoid hitting DB on every request
let cachedConfig: Record<string, string> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60 * 1000; // 60 seconds

export async function getSiteConfig() {
  const now = Date.now();
  if (cachedConfig && now - cacheTimestamp < CACHE_TTL) {
    return cachedConfig;
  }

  try {
    const settings = await prisma.siteSetting.findMany();
    // Convert array of key-value pairs to object
    const config = settings.reduce((acc: Record<string, string>, setting: { key: string; value: string }) => {
      // Mask sensitive data
      if (setting.key === 'oss_access_key_secret') {
        acc[setting.key] = setting.value ? '******' : '';
      } else {
        acc[setting.key] = setting.value;
      }
      return acc;
    }, {} as Record<string, string>);

    cachedConfig = config;
    cacheTimestamp = now;
    return config;
  } catch (error) {
    console.error('Failed to fetch config:', error);
    // Return stale cache if available, rather than empty object
    if (cachedConfig) return cachedConfig;
    return {};
  }
}

/** Call this after updating site settings to invalidate the cache */
export function invalidateSiteConfigCache() {
  cachedConfig = null;
  cacheTimestamp = 0;
}
