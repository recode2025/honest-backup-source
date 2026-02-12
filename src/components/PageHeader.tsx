'use client';

import { Breadcrumb, Typography } from 'antd';
import { HomeOutlined } from '@ant-design/icons';
import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { getOptimizedOssUrl, isOssImage } from '@/utils/image';

const { Title, Paragraph } = Typography;

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbItems: {
    title: React.ReactNode;
    href?: string;
  }[];
  backgroundImage?: string;
}

export default function PageHeader({ 
  title, 
  subtitle, 
  breadcrumbItems,
  backgroundImage = 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?fm=webp&fit=crop&q=80&w=2070' 
}: PageHeaderProps) {
  const tNav = useTranslations('Navbar');

  const optimizedBgImage = getOptimizedOssUrl(backgroundImage);

  const items = [
    { title: <Link href="/" className="text-zinc-400 hover:text-white transition-colors flex items-center gap-1"><HomeOutlined /> {tNav('home')}</Link> },
    ...breadcrumbItems.map((item) => ({
      title: item.href ? (
        <Link href={item.href} className="text-zinc-400 hover:text-white transition-colors">{item.title}</Link>
      ) : (
        <span className="text-white font-medium">{item.title}</span>
      )
    }))
  ];

  return (
    <div className="relative bg-zinc-900 py-20 sm:py-28 overflow-hidden">
      {/* Background Image & Overlay */}
      <div className="absolute inset-0 overflow-hidden">
        <Image
          src={optimizedBgImage}
          alt="Background"
          fill
          priority
          className="object-cover opacity-100" // Ensure visibility
          sizes="100vw"
          unoptimized={isOssImage(optimizedBgImage)}
        />
        {/* Overlay for readability - 60% opacity black */}
        <div className="absolute inset-0 bg-black/60" />
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          {/* Breadcrumb - Clean & Simple */}
          <div className="mb-8 inline-block">
            <div className="bg-black/40 backdrop-blur-md px-6 py-2 border border-white/20">
              <Breadcrumb 
                items={items} 
                className="text-base font-mono uppercase tracking-wide [&_.ant-breadcrumb-separator]:!text-zinc-500 [&_.ant-breadcrumb-link]:!flex [&_.ant-breadcrumb-link]:!items-center [&_a]:!text-zinc-300 [&_a:hover]:!text-white"
              />
            </div>
          </div>

          {/* Title */}
          <Title level={1} className="!text-white !mb-6 !text-4xl sm:!text-5xl !font-bold tracking-tight">
            {title}
          </Title>

          {/* Subtitle */}
          {subtitle && (
            <Paragraph className="!text-zinc-400 !text-lg sm:!text-xl max-w-2xl mx-auto leading-relaxed">
              {subtitle}
            </Paragraph>
          )}
        </div>
      </div>
    </div>
  );
}
