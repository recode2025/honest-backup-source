'use client'

import { useEffect, useState, createContext, useContext } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { App, Avatar, Button, Drawer, Dropdown, Tooltip } from 'antd'
import { Box, ChevronDown, ChevronRight, Compass, ExternalLink, Folders, GalleryHorizontal, Images, LayoutGrid, ListChecks, LogOut, Mail, Menu, Newspaper, PanelLeft, Settings2, UsersRound } from 'lucide-react'
import Brand from '@/components/Brand'
import type { Session } from '@/lib/session'

const groups = [
  { label: '工作区', items: [
    { path: 'dashboard', name: '概览', icon: LayoutGrid },
    { path: 'inquiries', name: '客户询价', icon: Mail },
  ] },
  { label: '网站内容', items: [
    { path: 'products', name: '产品管理', icon: Box },
    { path: 'categories', name: '产品分类', icon: Folders },
    { path: 'news', name: '企业动态', icon: Newspaper },
    { path: 'slides', name: '首页轮播', icon: GalleryHorizontal },
    { path: 'navbar', name: '导航菜单', icon: Compass },
    { path: 'media', name: '素材库', icon: Images },
  ] },
  { label: '系统', items: [
    { path: 'settings', name: '网站设置', icon: Settings2 },
    { path: 'users', name: '账号权限', icon: UsersRound },
    { path: 'logs', name: '操作日志', icon: ListChecks },
  ] },
]

const SessionContext = createContext<Session | null>(null)
export const useOperator = () => useContext(SessionContext)

export default function AdminClientLayout({ user, logo, children }: { user: Session | null; logo: string; children: React.ReactNode }) {
  const pathname = usePathname()
  const login = pathname === '/manager/login'
  const [drawer, setDrawer] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const { message } = App.useApp()
  const page = pathname.split('/')[2]
  const group = groups.find(group => group.items.some(i => i.path === page))
  const item = group?.items.find(i => i.path === page)

  useEffect(() => {
    if (!login && !user) window.location.replace('/manager/login')
    if (login && user) window.location.replace(user.role === 'admin' ? '/manager/dashboard' : '/manager/products')
  }, [login, user])

  if (login) return children
  if (!user) return null

  async function logout() {
    try {
      const result = await fetch('/api/auth/logout', { method: 'POST' })
      if (!result.ok) throw new Error()
      window.location.replace('/manager/login')
    } catch { message.error('未能退出，请重试') }
  }

  function navigation(mobile = false) {
    const compact = !mobile && collapsed
    return <>
      <div className="admin-brand">
        <Link href={user?.role === 'admin' ? '/manager/dashboard' : '/manager/products'} onClick={() => setDrawer(false)} aria-label="返回管理首页">
          <Brand src={logo} />
        </Link>
      </div>
      <nav aria-label="后台导航" className="admin-nav">
        {groups.map(section => {
          const items = section.items.filter(n => user?.role === 'admin' || ['products', 'media'].includes(n.path))
          if (!items.length) return null
          return <div className="nav-group" key={section.label}>
            <h2>{section.label}</h2>
            {items.map(({ path, name, icon: Icon }) => {
              const active = path === page
              return <Tooltip key={path} placement="right" title={compact ? name : undefined}>
                <Link prefetch={false} href={'/manager/' + path} onClick={() => setDrawer(false)} aria-label={name} aria-current={active ? 'page' : undefined}>
                  {active && <i aria-hidden />}
                  <Icon size={19} strokeWidth={active ? 2 : 1.7} /><span>{name}</span>
                </Link>
              </Tooltip>
            })}
          </div>
        })}
      </nav>
      <a className="sidebar-portal" href="/zh" target="_blank" rel="noopener" aria-label="访问官网"><ExternalLink size={17} /><span>访问官网</span></a>
    </>
  }

  return (
    <SessionContext.Provider value={user}>
      <div className="admin-shell" data-compact={collapsed}>
        <aside className="admin-sidebar">{navigation()}</aside>
        <Drawer title="内容管理" size={268} open={drawer} placement="left" onClose={() => setDrawer(false)}
          rootClassName="admin-drawer" destroyOnHidden>{navigation(true)}</Drawer>
        <div className="admin-stage">
          <header className="admin-bar">
            <Button className="admin-collapse" type="text" aria-label={collapsed ? '展开菜单' : '收起菜单'} icon={<PanelLeft size={19} />} onClick={() => setCollapsed(v => !v)} />
            <Button className="admin-mobile" type="text" aria-label="打开导航" icon={<Menu size={21} />} onClick={() => setDrawer(true)} />
            <div className="admin-crumb"><span>{group?.label}</span><ChevronRight size={14} /><b>{item?.name}</b></div>
            <div className="admin-bar-actions">
              <a href="/zh" target="_blank" rel="noopener">访问官网 <ExternalLink size={14} /></a>
              <Dropdown trigger={['click']} menu={{ items: [
                { key: 'account', disabled: true, label: user.role === 'admin' ? '管理员' : '产品编辑' },
                { key: 'logout', label: '退出登录', icon: <LogOut size={15} />, onClick: logout, danger: true },
              ] }}>
                <button type="button" aria-label="账号菜单" className="admin-account">
                  <Avatar size={32}>{user.username.slice(0, 1).toUpperCase()}</Avatar><span>{user.username}</span><ChevronDown size={15} />
                </button>
              </Dropdown>
            </div>
          </header>
          <main className="admin-main" key={page}>{children}</main>
        </div>
      </div>
    </SessionContext.Provider>
  )
}
