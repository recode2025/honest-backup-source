import React from 'react';
import AntdRegistry from '@/lib/AntdRegistry';
import AdminClientLayout from './AdminClientLayout';
import '../globals.css';
import { getSiteConfig } from '@/lib/config';
import UrlCleaner from "@/components/UrlCleaner";
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';

export const metadata = {
  title: '后台管理系统',
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const siteConfig = await getSiteConfig();
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  let user = null;

  if (token) {
    const verifiedUser = await verifyToken(token);
    if (verifiedUser) {
        user = verifiedUser as { username: string; role: string; id: number };
    }
  }
  
  return (
    <html lang="zh" suppressHydrationWarning>
      <body>
        <AntdRegistry>
          <UrlCleaner />
          <AdminClientLayout siteConfig={siteConfig} user={user || undefined}>{children}</AdminClientLayout>
        </AntdRegistry>
      </body>
    </html>
  );
}
