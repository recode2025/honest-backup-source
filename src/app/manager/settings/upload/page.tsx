import { redirect } from 'next/navigation';
import { managerRole } from '@/lib/session';
import { getAdminConfig } from '@/lib/config';
import { getOssConfig } from '@/lib/oss';
import UploadDebugPage from '@/components/UploadDebugPage';

async function checkAdmin() {
  const role = await managerRole();
  if (!role) redirect('/manager/login');
  if (role !== 'admin') redirect('/zh/403');
}

async function checkStorage(): Promise<Record<string, string>> {
  'use server';
  await checkAdmin();
  const [settings, active] = await Promise.all([getAdminConfig(), getOssConfig()]);
  return {
    '存储方式': settings.storage_provider || '自动选择',
    '当前生效': active ? '阿里云 OSS' : '本地文件',
    '访问方式': active ? active.accessMode === 'proxy' ? '代理访问' : '直接访问' : '本地访问',
    '访问凭证': active || (settings.oss_access_key_id && settings.oss_access_key_secret) ? '已配置' : '未配置',
    'Bucket': active?.bucket || settings.oss_bucket || '未配置',
    '地域': active?.region || settings.oss_region || '未配置',
    '自定义域名': active?.customDomain || settings.oss_domain || '未配置',
  };
}

export default async function UploadDiagnostics() {
  await checkAdmin();
  return <UploadDebugPage checkStorage={checkStorage} />;
}
