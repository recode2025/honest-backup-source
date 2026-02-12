'use client';

import { useTranslations, useLocale } from 'next-intl';
import { ArrowLeftOutlined, CalendarOutlined, UserOutlined } from '@ant-design/icons';
import { getLocalizedContent } from '@/utils/locale';
import PageHeader from '@/components/PageHeader';
import { Link } from '@/i18n/routing';
import { MdPreview } from 'md-editor-rt';
import 'md-editor-rt/lib/style.css';

export default function NewsDetailClient({ news }: { news: any }) {
  const t = useTranslations('News');
  const tNav = useTranslations('Navbar');
  const locale = useLocale();

  const title = getLocalizedContent(news.title, locale);
  const content = getLocalizedContent(news.content, locale);
  const date = new Date(news.date).toLocaleDateString(locale, { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '.');

  return (
    <div className="bg-white min-h-[100dvh] text-zinc-800">
      <PageHeader 
        title={t('title')} 
        subtitle={t('subtitle')}
        breadcrumbItems={[
          { title: tNav('news'), href: '/news' },
          { title: title.length > 20 ? title.substring(0, 20) + '...' : title }
        ]}
        backgroundImage="https://images.unsplash.com/photo-1504754524776-3f4fcf17ecb4?auto=format&fit=crop&q=80&w=2070"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <Link href="/news" className="inline-flex items-center text-zinc-500 hover:text-blue-600 mb-8 transition-colors group">
            <ArrowLeftOutlined className="mr-2 group-hover:-translate-x-1 transition-transform" />
            <span className="font-mono uppercase text-sm tracking-wider">Back to News</span>
        </Link>

        <article>
            <header className="mb-12 border-b border-zinc-200 pb-8">
                <div className="flex flex-wrap items-center gap-6 text-zinc-500 font-mono text-sm mb-6">
                    <span className="flex items-center">
                        <CalendarOutlined className="mr-2" />
                        {date}
                    </span>
                    <span className="w-px h-4 bg-zinc-300"></span>
                    <span className="flex items-center">
                        <UserOutlined className="mr-2" />
                        {news.author || 'Admin'}
                    </span>
                </div>
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-zinc-900 leading-tight break-words">
                    {title}
                </h1>
            </header>

            <div className="min-h-[200px]">
                <MdPreview 
                    modelValue={content} 
                    theme="light" 
                    className="!bg-transparent"
                />
            </div>
        </article>
      </div>
    </div>
  );
}
