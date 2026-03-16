
'use client';

import { useState, useEffect, useId } from 'react';
import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import { Select, Drawer, Button } from 'antd';
import { GlobalOutlined, MenuOutlined } from '@ant-design/icons';
import DynamicIcon from '@/components/DynamicIcon';

import { getLocalizedContent } from '@/utils/locale';
import { getOptimizedOssUrl } from '@/utils/image';
import { useOssConfig } from '@/contexts/OssConfigContext';

type MultiLangValue = {
  en: string;
  zh: string;
  ja: string;
};

type NavLink = {
  id: string;
  label: MultiLangValue | string | Record<string, unknown>;
  href: string;
  icon?: string;
  order: number;
};

interface NavbarProps {
  initialLinks?: NavLink[];
  initialConfig?: Record<string, unknown> | null;
}

export default function Navbar({ initialLinks = [], initialConfig = null }: NavbarProps) {
  const t = useTranslations('Navbar');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const selectId = useId();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navLinks, setNavLinks] = useState<NavLink[]>(initialLinks);
  const [siteConfig, setSiteConfig] = useState<Record<string, unknown> | null>(initialConfig);
  const ossConfig = useOssConfig();

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;
  const resolveLocalized = (value: unknown) =>
    getLocalizedContent(typeof value === 'string' || isRecord(value) ? value : null, locale);

  useEffect(() => {
    if (navLinks.length === 0) {
      // Fetch Navbar Links
      fetch('/api/navbar')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
              setNavLinks(data);
          } else {
              // Fallback to default if API returns empty (or error)
               setNavLinks([
                  { id: '1', href: '/', label: t('home'), order: 1 },
                  { id: '2', href: '/about', label: t('about'), order: 2 },
                  { id: '3', href: '/products', label: t('products'), order: 3 },
                  { id: '4', href: '/news', label: t('news'), order: 4 },
                  { id: '5', href: '/contact', label: t('contact'), order: 5 },
                ]);
          }
        })
        .catch(() => {
           // Fallback on error
           setNavLinks([
              { id: '1', href: '/', label: t('home'), order: 1 },
              { id: '2', href: '/about', label: t('about'), order: 2 },
              { id: '3', href: '/products', label: t('products'), order: 3 },
              { id: '4', href: '/news', label: t('news'), order: 4 },
              { id: '5', href: '/contact', label: t('contact'), order: 5 },
            ]);
        });
    }

    const fetchConfig = () => {
      fetch('/api/config')
        .then((res) => res.json())
        .then((data) => setSiteConfig(data))
        .catch((err) => console.error(err));
    };

    // Initial config fetch
    fetchConfig();

    // Refresh config when page becomes visible (e.g., returning from admin panel)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchConfig();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', fetchConfig);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', fetchConfig);
    };

  }, [t, navLinks.length]); // Removed siteConfig from dependencies to prevent infinite loop

  const getNavbarClass = () => 'bg-white/95 backdrop-blur text-zinc-900 border-b border-zinc-200';

  const handleLanguageChange = (newLocale: string) => {
    router.replace(pathname, { locale: newLocale });
  };

  const getLinkClass = (isActive: boolean) =>
    isActive
      ? '!text-zinc-900 bg-white border-2 border-zinc-900 shadow-none'
      : '!text-zinc-500 hover:bg-zinc-100 border-2 border-transparent hover:border-zinc-200 hover:!text-zinc-900';

  const getIconWrapClass = (isActive: boolean) =>
    isActive
      ? 'bg-zinc-900 text-white'
      : 'bg-zinc-200 text-zinc-500 group-hover:bg-zinc-300 group-hover:text-zinc-900';

  return (
    <nav className={`sticky top-0 z-50 transition-all duration-300 ${getNavbarClass()}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20">
          <div className="flex flex-1 justify-between items-center">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/" className="text-xl font-bold tracking-tight flex items-center gap-3 px-3 py-2 transition-colors text-zinc-900 hover:bg-zinc-100 border border-transparent hover:border-zinc-200 rounded-lg">
                {siteConfig && 'logo' in siteConfig && siteConfig.logo ? (
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg overflow-hidden bg-white shadow-sm border border-zinc-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getOptimizedOssUrl(
                        siteConfig.logo as string,
                        { width: 40, height: 40, format: 'webp', quality: 85 },
                        ossConfig.accessMode === 'direct',
                        ossConfig.customDomain
                      )}
                      alt="Company Logo"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : null}
                {siteConfig?.title ? (
                  <span className="font-bold uppercase tracking-wider text-zinc-900">
                    {resolveLocalized(siteConfig.title)}
                  </span>
                ) : ''}
              </Link>
            </div>
            {/* Centered Navigation */}
            <div className="hidden lg:flex lg:space-x-2 flex-1 justify-center">
              {navLinks.map((link) => {
                const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.id}
                    href={link.href}
                    className={`group inline-flex items-center gap-3 px-5 py-2.5 text-xs font-bold uppercase tracking-widest transition-all duration-200 ${getLinkClass(isActive)}`}
                  >
                    {link.icon ? (
                      <span className={`flex h-6 w-6 items-center justify-center transition-colors ${getIconWrapClass(isActive)}`}>
                        <DynamicIcon icon={link.icon || ''} className="text-sm" />
                      </span>
                    ) : null}
                    <span>{getLocalizedContent(link.label, locale)}</span>
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden lg:block">
              <div className="border-2 border-zinc-200 hover:border-zinc-900 transition-colors bg-white flex items-center h-[38px]">
                <Select
                  id={`${selectId}-desktop`}
                  value={locale}
                  variant="borderless"
                  className="min-w-[132px] text-zinc-900"
                  // @ts-expect-error - popupClassName is deprecated in recent versions but we use classNames in Antd 5.x
                  classNames={{ popup: "bg-white text-zinc-700 rounded-none" }}
                  style={{ color: '#18181b', borderRadius: 0, height: '34px' }}
                  onChange={handleLanguageChange}
                  suffixIcon={<GlobalOutlined className="text-zinc-900" />}
                  options={[
                    { value: 'zh', label: <span className="text-zinc-900 font-bold tracking-wider">CN 中文</span> },
                    { value: 'en', label: <span className="text-zinc-900 font-bold tracking-wider">EN English</span> },
                    { value: 'ja', label: <span className="text-zinc-900 font-bold tracking-wider">JP 日本語</span> },
                  ]}
                />
              </div>
            </div>
            <div className="lg:hidden flex items-center">
              <Button
                type="text"
                icon={<MenuOutlined className="text-2xl text-zinc-900" />}
                onClick={() => setMobileMenuOpen(true)}
              />
            </div>
          </div>
        </div>
      </div>

      <Drawer
        title={null}
        placement="right"
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        styles={{ 
            wrapper: { width: '100%', maxWidth: '300px' },
            body: { padding: 0, backgroundColor: '#ffffff' } 
        }}
        closeIcon={<span className="text-zinc-700 text-xl">×</span>}
      >
        <div className="flex flex-col h-full bg-white text-zinc-900 p-6">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  {siteConfig && 'logo' in siteConfig && siteConfig.logo ? (
                    <div className="flex items-center justify-center w-8 h-8 rounded-md overflow-hidden bg-white shadow-sm border border-zinc-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getOptimizedOssUrl(
                          siteConfig.logo as string,
                          { width: 32, height: 32, format: 'webp', quality: 85 },
                          ossConfig.accessMode === 'direct',
                          ossConfig.customDomain
                        )}
                        alt="Company Logo"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : null}
                  <span className="text-xl font-bold uppercase tracking-wider">
                    {siteConfig?.title ? resolveLocalized(siteConfig.title) : 'Menu'}
                  </span>
                </div>
            </div>
            
          <div className="space-y-2 flex-1">
            {navLinks.map((link) => {
               const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
               return (
                <Link
                  key={link.id}
                  href={link.href}
                  className={`flex items-center px-4 py-3 text-sm font-bold uppercase tracking-wider transition-all border-l-2 ${
                      isActive 
                      ? 'bg-zinc-100 text-zinc-900 border-zinc-900' 
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 border-transparent'
                  }`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {link.icon ? (
                    <span className={`mr-3 flex h-6 w-6 items-center justify-center ${isActive ? 'text-zinc-900' : 'text-zinc-500'}`}>
                      <DynamicIcon icon={link.icon || ''} className="text-lg" />
                    </span>
                  ) : null}
                  <span>{getLocalizedContent(link.label, locale)}</span>
                </Link>
              );
            })}
          </div>
          
          <div className="pt-6 border-t border-zinc-200">
             <div className="mb-3 text-zinc-500 text-xs font-bold uppercase tracking-widest">{t('language')}</div>
             <div className="grid grid-cols-3 gap-2">
                 {['zh', 'en', 'ja'].map((lang) => (
                     <button
                        key={lang}
                        onClick={() => handleLanguageChange(lang)}
                        className={`py-2 text-xs font-bold uppercase tracking-wider transition-all border ${
                            locale === lang 
                            ? 'bg-zinc-900 text-white border-zinc-900'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-900 hover:text-zinc-900'
                        }`}
                     >
                        {lang === 'zh' ? 'CN' : lang === 'en' ? 'EN' : 'JP'}
                     </button>
                 ))}
             </div>
          </div>
        </div>
      </Drawer>
    </nav>
  );
}
