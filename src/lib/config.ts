import { prisma } from '@/lib/prisma';

export async function getSiteConfig() {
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
    
    return config;
  } catch (error) {
    console.error('Failed to fetch config:', error);
    return {};
  }
}
