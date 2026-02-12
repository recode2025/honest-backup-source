'use client';

import { ProLayout } from '@ant-design/pro-components';
import { Dropdown, theme, App } from 'antd';
import { 
  LogoutOutlined, 
  DashboardOutlined, 
  ShoppingOutlined, 
  FileTextOutlined,
  MailOutlined,
  SettingOutlined,
  MenuOutlined,
  UserOutlined,
  AppstoreOutlined
} from '@ant-design/icons';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { NextIntlClientProvider, useTranslations } from 'next-intl';
import zhMessages from '../../../messages/zh.json';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { useEffect, useState } from 'react';

// Inner component to access translations
function AdminLayoutInner({ children, user: initialUser }: { children: React.ReactNode, user?: { username: string; role: string; id: number } }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('Admin');
  const settings = {
    fixSiderbar: true,
    layout: 'mix' as const,
    splitMenus: false,
  };
  const { token } = theme.useToken();
  const user = initialUser;

  // If it's the login page, render children directly without the layout
  if (pathname === '/manager/login') {
    return <>{children}</>;
  }

  const allRoutes = [
    {
      path: '/manager/dashboard',
      name: t('dashboard'),
      icon: <DashboardOutlined />,
      key: 'dashboard',
    },
    {
      type: 'divider',
      key: 'divider-1',
    },
    {
      name: '内容管理',
      type: 'group',
      key: 'group-content',
      children: [
        {
          path: '/manager/products',
          name: t('products'),
          icon: <ShoppingOutlined />,
          key: 'products',
        },
        {
          path: '/manager/categories',
          name: '分类管理',
          icon: <AppstoreOutlined />,
          key: 'categories',
        },
        {
          path: '/manager/news',
          name: t('news'),
          icon: <FileTextOutlined />,
          key: 'news',
        },
      ],
    },
    {
      type: 'divider',
      key: 'divider-2',
    },
    {
      name: '运营中心',
      type: 'group',
      key: 'group-operations',
      children: [
        {
          path: '/manager/inquiries',
          name: t('inquiries'),
          icon: <MailOutlined />,
          key: 'inquiries',
        },
        {
          path: '/manager/navbar',
          name: t('navbar'),
          icon: <MenuOutlined />,
          key: 'navbar',
        },
        {
          path: '/manager/logs',
          name: '操作日志',
          icon: <FileTextOutlined />,
          key: 'logs',
        },
      ],
    },
    {
      type: 'divider',
      key: 'divider-3',
    },
    {
      name: '系统管理',
      type: 'group',
      key: 'group-system',
      children: [
        {
          path: '/manager/users',
          name: '用户管理',
          icon: <UserOutlined />,
          key: 'users',
        },
        {
          path: '/manager/settings',
          name: '系统设置',
          icon: <SettingOutlined />,
          key: 'settings',
        },
      ],
    },
  ];

  const filterRoutes = (routes: any[], role: string): any[] => {
    return routes.map(route => {
      const children = route.children || route.routes;
      if (children) {
        const filteredChildren = filterRoutes(children, role);
        if (filteredChildren.length > 0) {
          return { ...route, children: filteredChildren, routes: filteredChildren };
        }
        return null;
      }
      // Leaf node
      if (role === 'admin') return route;
      if (role === 'editor') {
         return route.path === '/manager/products' ? route : null;
      }
      return null;
    }).filter(Boolean);
  };

  const filteredRoutes = user ? filterRoutes(allRoutes, user.role) : [];

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      // Force full page reload to ensure cookies are cleared and URL is clean (no ?_rsc=)
      window.location.href = '/manager/login';
    }
  };

  return (
    <div style={{ height: '100vh' }}>
      <ProLayout
        title="后台管理系统"
        logo={null}
        {...settings}
        location={{
          pathname,
        }}
        menuItemRender={(item, dom) => (
          <Link href={item.path || '/manager/dashboard'}>{dom}</Link>
        )}
        route={{
          routes: filteredRoutes,
        }}
        actionsRender={() => [
          <Dropdown
            key="avatar"
            menu={{
              items: [
                {
                  key: 'logout',
                  icon: <LogoutOutlined />,
                  label: t('logout'),
                  onClick: handleLogout,
                },
              ],
            }}
          >
            <div className="flex items-center cursor-pointer px-4">
              <span className="mr-2">{user?.username || '管理员'}</span>
            </div>
          </Dropdown>,
        ]}
      >
        {children}
      </ProLayout>
    </div>
  );
}

interface AdminClientLayoutProps {
  children: React.ReactNode;
  siteConfig?: Record<string, string>;
  user?: { username: string; role: string; id: number };
}

export default function AdminClientLayout({ children, siteConfig, user }: AdminClientLayoutProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="h-screen w-full flex items-center justify-center bg-gray-50"></div>;
  }

  return (
    <ConfigProvider 
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: siteConfig?.theme_primary_color || '#334155',
          colorBgLayout: '#f5f7fb',
          colorBgContainer: '#ffffff',
          borderRadius: 10,
          colorBorderSecondary: '#eef1f6',
        },
      }}
    >
      <NextIntlClientProvider locale="zh" messages={zhMessages}>
        <App>
          <AdminLayoutInner user={user}>{children}</AdminLayoutInner>
        </App>
      </NextIntlClientProvider>
    </ConfigProvider>
  );
}
