'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { NextIntlClientProvider } from 'next-intl';
import { MotionConfig, motion } from 'motion/react';
import { Toaster, toast } from 'sonner';
import {
  ArrowUpRight, Box, ChevronDown, FileText, Globe, LayoutDashboard, ListTree,
  LogOut, Mail, Menu, MenuSquare, PanelLeft, ScrollText, Settings2, Users,
} from 'lucide-react';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import zhMessages from '../../../messages/zh.json';

type User = { username: string; role: string };

const sections = [
  { name: '', links: [
    { path: 'dashboard', label: '仪表盘', icon: LayoutDashboard, tab: '概览' },
    { path: 'inquiries', label: '询盘管理', icon: Mail, tab: '询盘' },
  ] },
  { name: '内容管理', links: [
    { path: 'products', label: '产品管理', icon: Box, tab: '产品' },
    { path: 'categories', label: '分类管理', icon: ListTree, tab: '' },
    { path: 'news', label: '新闻管理', icon: FileText, tab: '新闻' },
    { path: 'navbar', label: '导航管理', icon: MenuSquare, tab: '' },
  ] },
  { name: '系统管理', links: [
    { path: 'users', label: '用户管理', icon: Users, tab: '' },
    { path: 'logs', label: '操作日志', icon: ScrollText, tab: '' },
    { path: 'settings', label: '网站设置', icon: Settings2, tab: '' },
  ] },
];

function Navigation({ admin, close }: { admin: boolean; close?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="grid gap-6" aria-label="管理后台">
      {sections.map(({ name, links }) => {
        const allowed = admin ? links : links.filter(link => link.path === 'products');
        if (!allowed.length) return null;
        return (
          <div key={name} className="grid gap-1">
            {name && <h2 className="px-3 pb-1 text-[0.8125rem] font-medium text-muted-foreground">{name}</h2>}
            {allowed.map(({ path, label, icon: Icon }) => {
              const href = '/manager/' + path;
              const active = pathname === href || pathname.startsWith(href + '/');
              return (
                <Link key={path} href={href} aria-current={active ? 'page' : undefined} onClick={close}
                  className={cn('relative isolate flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors',
                    active ? 'font-semibold text-primary' : 'hover:bg-muted')}>
                  {active && <motion.span layoutId={close ? 'sheet-link' : 'sidebar-link'}
                    transition={{ duration: 0.2 }} className="absolute inset-0 -z-10 rounded-xl bg-primary/10" />}
                  <Icon className="size-[1.1875rem]" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

function MobileTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="常用功能" className="manager-glass manager-tabs fixed left-1/2 z-30 flex w-[92%] max-w-[23rem] -translate-x-1/2 gap-1 rounded-[1.65rem] border p-1 shadow-md lg:hidden">
      {sections.flatMap(section => section.links).filter(link => link.tab).map(({ path, icon: Icon, tab }) => {
        const href = '/manager/' + path;
        const active = pathname === href || pathname.startsWith(href + '/');
        return (
          <Link key={path} href={href} aria-current={active ? 'page' : undefined}
            className={cn('flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-[1.4rem] text-xs font-medium',
              active ? 'bg-primary/10 font-semibold text-primary' : 'text-muted-foreground hover:bg-muted')}>
            <Icon className="size-5" aria-hidden />{tab}
          </Link>
        );
      })}
    </nav>
  );
}

function AccountMenu({ user }: { user: User }) {
  const [pending, setPending] = useState(false);
  async function logout() {
    setPending(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error();
      window.location.replace('/manager/login');
    } catch {
      setPending(false);
      toast.error('退出登录失败，请重试');
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="gap-2 rounded-full px-2 max-[24rem]:size-11 max-[24rem]:px-0" disabled={pending} aria-label={user.username + ' 的账号菜单'}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/10 font-semibold text-primary" aria-hidden>
            {user.username.slice(0, 1).toUpperCase()}
          </span>
          <span className="hidden max-w-36 truncate sm:block">{user.username}</span>
          <ChevronDown className="size-3.5 text-muted-foreground max-[24rem]:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-w-[80vw] min-w-40 rounded-xl p-1.5">
        <DropdownMenuLabel className="truncate">{user.username} · {user.role === 'admin' ? '管理员' : '编辑'}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logout} className="min-h-11 cursor-pointer"><LogOut />退出所有设备</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ManagerShell({ user, children }: { user: User; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const admin = user.role === 'admin';

  return (
    <div className="flex min-h-dvh">
      <a className="sr-only focus:fixed focus:top-2 focus:left-3 focus:z-50 focus:not-sr-only focus:rounded-lg focus:bg-card focus:p-3" href="#page">跳到主要内容</a>
      <aside id="sidebar" className={cn('manager-sidebar sticky top-0 hidden h-dvh w-60 shrink-0 overflow-y-auto px-4 pb-6 xl:w-[15.75rem]', !collapsed && 'lg:block')}>
        <Link href={admin ? '/manager/dashboard' : '/manager/products'} className="mx-2 mb-5 flex min-h-20 items-center border-b border-white/10 px-1 text-white">
          <Brand />
        </Link>
        <Navigation admin={admin} />
      </aside>
      <div className="min-w-0 flex-1">
        <header className="manager-glass sticky top-0 z-30 flex min-h-16 items-center gap-1 border-b px-2 sm:gap-2 sm:px-6 lg:px-8">
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? '展开侧边栏' : '收起侧边栏'}
            aria-expanded={!collapsed} aria-controls="sidebar" onClick={() => setCollapsed(!collapsed)}><PanelLeft className="size-5" /></Button>
          <Dialog open={menu} onOpenChange={setMenu}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="打开导航菜单"><Menu className="size-5" /></Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-sm" aria-describedby={undefined}>
              <DialogTitle className="text-left">管理后台</DialogTitle>
              <Navigation admin={admin} close={() => setMenu(false)} />
            </DialogContent>
          </Dialog>
          <span className="truncate text-sm font-semibold max-[20rem]:hidden"><span className="max-[24rem]:hidden">管理</span>后台</span>
          <Button asChild variant="ghost" className="ml-auto text-muted-foreground max-[24rem]:size-11 max-[24rem]:px-0">
            <Link href="/zh" target="_blank" rel="noopener" aria-label="查看网站">
              <Globe className="size-5 min-[24rem]:hidden" />
              <span className="max-[24rem]:sr-only">查看网站</span><ArrowUpRight className="max-[24rem]:hidden" />
            </Link>
          </Button>
          <AccountMenu user={user} />
        </header>
        <main id="page" className={cn('manager-content px-4 py-6 sm:px-7 lg:px-10 lg:py-8', admin && 'manager-has-tabs')}>
          {children}
        </main>
      </div>
      {admin && <MobileTabs />}
    </div>
  );
}

export default function AdminClientLayout({ children, user }: { children: ReactNode; user: User | null }) {
  const pathname = usePathname();
  return (
    <NextIntlClientProvider locale="zh" messages={zhMessages} timeZone="Asia/Shanghai">
      <MotionConfig reducedMotion="user">
        {pathname === '/manager/login' || !user
          ? children
          : <ManagerShell user={user}>{children}</ManagerShell>}
        <Toaster theme="system" position="top-center" />
      </MotionConfig>
    </NextIntlClientProvider>
  );
}
