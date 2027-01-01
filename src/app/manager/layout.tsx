import type { Metadata } from 'next'
import DesignProvider from '@/components/DesignProvider'
import '../globals.css'
import './manager.css'

export const metadata: Metadata = { title: '内容管理 · 奥内斯特', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body><DesignProvider admin>{children}</DesignProvider></body>
    </html>
  )
}
