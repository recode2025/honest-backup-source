import { App } from 'antd'
import type { Metadata } from 'next'
import DesignProvider from '@/components/DesignProvider'
import { currentUser } from '@/lib/auth'
import { siteInfo } from '@/lib/site'
import AdminClientLayout from './AdminClientLayout'
import '../globals.css'
import './admin.css'

export const metadata: Metadata = { title: '内容管理 · 奥内斯特', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, info] = await Promise.all([currentUser(), siteInfo('zh')])
  return <html lang="zh-CN">
    <body>
      <DesignProvider admin>
        <App component={false}><AdminClientLayout logo={info.logo} user={user}>{children}</AdminClientLayout></App>
      </DesignProvider>
    </body>
  </html>
}
