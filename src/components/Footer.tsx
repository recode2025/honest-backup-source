'use client';

import { getLocalizedContent } from '@/utils/locale';
import { Link } from '@/i18n/routing';
import { useTranslations, useLocale } from 'next-intl';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { Modal } from 'antd';
import { EnvironmentOutlined, MailOutlined, PhoneOutlined, WechatOutlined } from '@ant-design/icons';
import ProtectedPhone from '@/components/ProtectedPhone';

interface FooterProps {
  initialConfig?: Record<string, string>;
}

export default function Footer({ initialConfig = {} }: FooterProps) {
  const t = useTranslations('Footer');
  const tNavbar = useTranslations('Navbar');
  const locale = useLocale();
  const [siteConfig, setSiteConfig] = useState<Record<string, string>>(initialConfig);
  const [wechatOpen, setWechatOpen] = useState(false);

  const siteTitle = (siteConfig?.title && getLocalizedContent(siteConfig.title, locale)) || 'Honest Website';
  const footerDesc =
    (siteConfig?.footerDesc && getLocalizedContent(siteConfig.footerDesc, locale)) ||
    (siteConfig?.description && getLocalizedContent(siteConfig.description, locale)) ||
    t('aboutDesc');
  const address = (siteConfig?.contactAddress && getLocalizedContent(siteConfig.contactAddress, locale)) || siteConfig?.address || t('address');
  const copyright = (siteConfig?.copyright && getLocalizedContent(siteConfig.copyright, locale)) || `© ${new Date().getFullYear()} Honest Machining. All rights reserved.`;

  useEffect(() => {
    if (Object.keys(siteConfig).length === 0) {
      fetch('/api/config')
        .then(res => res.json())
        .then(data => {
            if (data && !data.error) {
                setSiteConfig(data);
            }
        })
        .catch(err => console.error(err));
    }
  }, []); // Empty dependency array to prevent infinite loop

  const wechatLabel = locale === 'zh' ? '微信' : 'WeChat';

  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800 relative overflow-hidden font-sans pb-[env(safe-area-inset-bottom)]">
      {/* Industrial grid background pattern */}
      <div className="absolute inset-0 opacity-[0.03] hidden md:block" style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-8">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 bg-white text-zinc-950 flex items-center justify-center text-2xl font-bold border-2 border-zinc-200 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.2)]">
                {typeof siteTitle === 'string' ? siteTitle.slice(0, 1) : 'H'}
              </div>
              <div>
                <div className="text-2xl font-bold tracking-tight text-white uppercase">{siteTitle}</div>
                <div className="text-xs uppercase tracking-[0.2em] text-zinc-500 font-mono mt-1">Precision Manufacturing</div>
              </div>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed max-w-md font-mono">
              {footerDesc}
            </p>

          </div>
          
          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-[0.2em] mb-8 flex items-center">
              <span className="w-2 h-2 bg-blue-600 mr-2"></span>
              {t('quickLinks')}
            </h3>
            <ul className="space-y-4">
              {[
                { href: '/', label: tNavbar('home') },
                { href: '/about', label: tNavbar('about') },
                { href: '/products', label: tNavbar('products') },
                { href: '/news', label: tNavbar('news') },
                { href: '/contact', label: tNavbar('contact') },
              ].map((link) => (
                <li key={link.href}>
                  <Link 
                    href={link.href} 
                    className="group flex items-center text-zinc-400 hover:text-white transition-colors duration-200 text-sm font-mono uppercase tracking-wide"
                  >
                    <span className="w-0 group-hover:w-2 h-[1px] bg-blue-500 mr-0 group-hover:mr-2 transition-all duration-300"></span>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="lg:col-span-4">
            <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-[0.2em] mb-8 flex items-center">
              <span className="w-2 h-2 bg-blue-600 mr-2"></span>
              {t('contactInfo')}
            </h3>
            <div className="space-y-5 text-zinc-400 text-sm">
              {address && (
                <div className="flex items-start gap-4 group">
                  <span className="h-8 w-8 bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-500 group-hover:border-blue-500 transition-colors">
                    <EnvironmentOutlined />
                  </span>
                  <span className="pt-1 font-mono leading-relaxed">{address}</span>
                </div>
              )}
              {siteConfig.email && (
                <div className="flex items-center gap-4 group">
                  <span className="h-8 w-8 bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-500 group-hover:border-blue-500 transition-colors">
                    <MailOutlined />
                  </span>
                  <a href={`mailto:${siteConfig.email}`} className="hover:text-white transition-colors font-mono">
                    {siteConfig.email}
                  </a>
                </div>
              )}
              {siteConfig.phone && (
                <div className="flex items-center gap-4 group">
                  <span className="h-8 w-8 bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-500 group-hover:border-blue-500 transition-colors">
                    <PhoneOutlined />
                  </span>
                  <ProtectedPhone phone={siteConfig.phone} className="hover:text-white transition-colors font-mono" />
                </div>
              )}
              {siteConfig.wechat && (
                <button type="button" onClick={() => setWechatOpen(true)} className="flex items-center gap-4 text-left group w-full">
                  <span className="h-8 w-8 bg-zinc-900 border border-zinc-800 flex items-center justify-center text-green-500 group-hover:border-green-500 transition-colors">
                    <WechatOutlined />
                  </span>
                  <span className="text-zinc-400 hover:text-white transition-colors font-mono">{siteConfig.wechat}</span>
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="mt-16 pt-8 border-t border-zinc-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="text-zinc-500 text-xs text-center md:text-left font-mono uppercase tracking-wide">
            {copyright}
            {siteConfig.icp && (
              <span className="ml-4 pl-4 border-l border-zinc-700">
                {siteConfig.icp}
              </span>
            )}
          </div>
          <div className="text-zinc-600 text-xs font-mono uppercase">
            SYSTEM STATUS: ONLINE
          </div>
        </div>
      </div>
      
      {siteConfig.wechat && (
        <Modal
          title={<span className="font-bold uppercase tracking-wide">{wechatLabel}</span>}
          open={wechatOpen}
          onCancel={() => setWechatOpen(false)}
          footer={null}
          centered
          className="industrial-modal"
          width={300}
        >
          <div className="flex flex-col items-center justify-center py-6">
            <div className="w-56 h-56 bg-white border-2 border-zinc-900 p-2 flex items-center justify-center">
              <Image
                src={siteConfig.wechatQr || `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(siteConfig.wechat || '')}`}
                alt={wechatLabel}
                width={208}
                height={208}
                className="w-full h-full"
                unoptimized
              />
            </div>
            <div className="mt-4 text-zinc-500 text-xs font-mono uppercase tracking-widest">
              Scan to Connect
            </div>
          </div>
        </Modal>
      )}
    </footer>
  );
}