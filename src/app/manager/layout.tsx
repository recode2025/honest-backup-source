import { cookies } from 'next/headers';
import { validateSession } from '@/lib/session';
import { getSiteConfig } from '@/lib/config';
import { OssConfigProvider } from '@/contexts/OssConfigContext';
import UrlCleaner from '@/components/UrlCleaner';
import AdminClientLayout from './AdminClientLayout';
import '../globals.css';
import './manager.css';

export const metadata = {
  title: 'HONEST · 管理后台',
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get('admin_token')?.value;
  const payload = token ? await validateSession(token) : null;
  const user = payload && typeof payload.username === 'string' && (payload.role === 'admin' || payload.role === 'editor')
    ? { username: payload.username, role: payload.role }
    : null;
  const config: Record<string, string> = user ? await getSiteConfig() : {};

  return (
    <html lang="zh-CN">
      <body className="manager-root">
        <UrlCleaner />
        <OssConfigProvider initialMode={config.oss_access_mode} domain={config.oss_domain}>
          <AdminClientLayout user={user}>{children}</AdminClientLayout>
        </OssConfigProvider>
      </body>
    </html>
  );
}
