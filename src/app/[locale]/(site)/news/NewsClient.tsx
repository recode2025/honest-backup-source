'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Typography, Skeleton } from 'antd';
import { ArrowRightOutlined, CalendarOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { getLocalizedContent } from '@/utils/locale';
import PageHeader from '@/components/PageHeader';
import { Link } from '@/i18n/routing';

const { Title, Paragraph } = Typography;

interface NewsItem {
  id: number;
  title: string;
  summary: string;
  date: string;
}

export default function NewsClient({ siteConfig }: { siteConfig?: Record<string, string> }) {
  const t = useTranslations('News');
  const tNav = useTranslations('Navbar');
  const locale = useLocale();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
      fetch('/api/news')
          .then(res => res.json())
          .then((data: { success: boolean; data: NewsItem[] }) => {
              if (data.success) {
                  setNews(data.data);
              }
          })
          .catch(err => console.error(err))
          .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-white min-h-[100dvh]">
      <PageHeader 
        title={t('title')} 
        subtitle={t('subtitle')}
        breadcrumbItems={[
          { title: tNav('news') }
        ]}
        backgroundImage={siteConfig?.hero_news_bg || "https://images.unsplash.com/photo-1504754524776-3f4fcf17ecb4?fm=webp&fit=crop&q=80&w=2070"}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="border-t border-zinc-200">
            {loading ? (
                // Loading Skeleton
                [1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="py-12 border-b border-zinc-200 flex flex-col md:flex-row gap-8">
                        <div className="w-full md:w-48 shrink-0">
                            <Skeleton.Input active size="small" style={{ width: 120 }} />
                        </div>
                        <div className="flex-1 space-y-4">
                            <Skeleton.Input active block style={{ height: 32 }} />
                            <Skeleton active paragraph={{ rows: 2 }} title={false} className="opacity-50" />
                        </div>
                    </div>
                ))
            ) : (
                // News List
                news.map((item) => (
                    <Link href={`/news/${item.id}`} key={item.id} className="block group">
                        <div className="py-12 border-b border-zinc-200 flex flex-col md:flex-row gap-6 md:gap-12 transition-all duration-300 hover:bg-zinc-50 px-4 md:px-8 -mx-4 md:-mx-8">
                            {/* Date Column */}
                            <div className="w-full md:w-48 shrink-0 flex flex-row md:flex-col items-center md:items-start gap-3 md:gap-1">
                                <span className="font-mono text-zinc-500 text-sm md:text-base group-hover:text-blue-600 transition-colors">
                                    {new Date(item.date).toLocaleDateString(locale, { year: 'numeric', month: '2-digit', day: '2-digit' }).replace(/\//g, '.')}
                                </span>
                                <div className="h-px flex-1 bg-zinc-200 md:hidden"></div>
                            </div>

                            {/* Content Column */}
                            <div className="flex-1">
                                <h3 className="text-xl md:text-2xl font-bold text-zinc-900 mb-4 group-hover:text-blue-600 transition-colors line-clamp-2">
                                    {getLocalizedContent(item.title, locale)}
                                </h3>
                                <p className="text-zinc-600 leading-relaxed line-clamp-2 md:line-clamp-3">
                                    {getLocalizedContent(item.summary, locale)}
                                </p>
                                
                                <div className="mt-6 flex items-center text-zinc-500 text-sm font-mono uppercase tracking-wider group-hover:text-blue-600 transition-colors md:hidden">
                                    <span>Read Article</span>
                                    <ArrowRightOutlined className="ml-2" />
                                </div>
                            </div>

                            {/* Arrow Column (Desktop) */}
                            <div className="hidden md:flex items-center justify-end w-12 shrink-0">
                                <div className="w-10 h-10 rounded-full border border-zinc-300 flex items-center justify-center text-zinc-400 group-hover:border-blue-600 group-hover:text-blue-600 group-hover:rotate-[-45deg] transition-all duration-300">
                                    <ArrowRightOutlined />
                                </div>
                            </div>
                        </div>
                    </Link>
                ))
            )}
        </div>
      </div>
    </div>
  );
}
