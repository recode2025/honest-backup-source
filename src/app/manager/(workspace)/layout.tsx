import { App } from 'antd'
import { redirect } from 'next/navigation'
import { currentUser } from '@/lib/auth'
import { siteInfo } from '@/lib/site'
import AdminClientLayout from './AdminClientLayout'
import './admin.css'

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const [user, info] = await Promise.all([currentUser(), siteInfo('zh')])
  if (!user) redirect('/manager/login')
  return (
    <App component={false}>
      <AdminClientLayout logo={info.logo} user={user}>{children}</AdminClientLayout>
    </App>
  )
}
