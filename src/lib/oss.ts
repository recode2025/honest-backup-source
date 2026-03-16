import { prisma } from '@/lib/prisma';

export interface OssConfig {
  accessKeyId: string;
  accessKeySecret: string;
  bucket: string;
  region: string;
  endpoint?: string;
  customDomain?: string;
  accessMode?: 'direct' | 'proxy';
}

export async function getOssConfig(): Promise<OssConfig | null> {
  // 1. Try to fetch from database
  try {
    const settings = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ['oss_access_key_id', 'oss_access_key_secret', 'oss_bucket', 'oss_region', 'oss_domain', 'oss_access_mode', 'storage_provider']
        }
      }
    });

    const configMap = settings.reduce((acc: Record<string, string>, setting: { key: string; value: string }) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    // If local storage is explicitly selected, return null to force mock mode
    if (configMap.storage_provider === 'local') {
        return null;
    }

    if (configMap.oss_access_key_id && configMap.oss_access_key_secret && configMap.oss_bucket && configMap.oss_region) {
      return {
        accessKeyId: configMap.oss_access_key_id,
        accessKeySecret: configMap.oss_access_key_secret,
        bucket: configMap.oss_bucket,
        region: configMap.oss_region,
        customDomain: configMap.oss_domain || undefined,
        accessMode: (configMap.oss_access_mode as 'direct' | 'proxy') || 'direct',
        // endpoint is optional, ali-oss will derive it from region
        // endpoint: `https://${configMap.oss_bucket}.${configMap.oss_region}.aliyuncs.com`
      };
    }
  } catch (error) {
    console.warn('Failed to fetch OSS config from DB, falling back to env', error);
  }

  // 2. Fallback to environment variables
  if (process.env.OSS_ACCESS_KEY_ID && process.env.OSS_ACCESS_KEY_SECRET && process.env.OSS_BUCKET && process.env.OSS_REGION) {
    return {
      accessKeyId: process.env.OSS_ACCESS_KEY_ID,
      accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
      bucket: process.env.OSS_BUCKET,
      region: process.env.OSS_REGION,
      endpoint: process.env.OSS_ENDPOINT,
      customDomain: process.env.OSS_CUSTOM_DOMAIN,
      accessMode: (process.env.OSS_ACCESS_MODE as 'direct' | 'proxy') || 'direct',
    };
  }

  return null;
}

// Helper function to build direct OSS URL
export function buildDirectOssUrl(ossConfig: OssConfig, objectKey: string): string {
  if (ossConfig.customDomain) {
    // Use custom domain (e.g., CDN/DCDN)
    return `${ossConfig.customDomain.replace(/\/$/, '')}/${objectKey.replace(/^\//, '')}`;
  }

  // Use specific OSS domain for resor-honest bucket
  return `https://resor-honest.oss-cn-beijing.aliyuncs.com/${objectKey.replace(/^\//, '')}`;
}
