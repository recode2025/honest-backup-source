'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Col, Row, Typography, Skeleton, Button } from 'antd';
import { ArrowRightOutlined, RightOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { getLocalizedContent } from '@/utils/locale';

const { Title, Paragraph } = Typography;

interface Product {
  id: number;
  name: string;
  image: string;
  status: string;
  summary?: string | Record<string, unknown>;
  description?: string | Record<string, unknown>;
  [key: string]: unknown;
}

export default function FeaturedProducts() {
  const t = useTranslations('Products');
  const locale = useLocale();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          // Take first 12 active products
          setProducts(data.data.filter((p: Product) => p.status === 'active').slice(0, 12));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between mb-12">
                <Skeleton.Input active size="large" style={{ width: 220 }} />
                <Skeleton.Button active size="default" />
            </div>
            <Row gutter={[32, 32]}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => (
                    <Col xs={24} sm={12} lg={6} key={i}>
                      <div className="h-full border border-zinc-200 bg-white overflow-hidden shadow-sm">
                        <div className="h-56 w-full bg-zinc-100 animate-pulse flex items-center justify-center">
                          <Skeleton.Image active={false} className="opacity-40" />
                        </div>
                        <div className="p-6">
                          <Skeleton active paragraph={{ rows: 2 }} title={{ width: '80%' }} />
                        </div>
                      </div>
                    </Col>
                ))}
            </Row>
        </div>
      </div>
    );
  }

  // If no products, fallback to static mock or just return nothing. 
  // Returning nothing might look empty, but better than broken links.
  if (products.length === 0) return null;

  return (
    <div className="w-full">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between mb-12">
          <div className="space-y-3">
            <span className="text-blue-600 font-bold tracking-widest uppercase text-sm block">Selection</span>
            <Title level={2} className="mb-0 text-zinc-900 !font-bold uppercase tracking-tight">{t('featuredTitle')}</Title>
          </div>
          <Link href="/products">
            <Button type="text" size="large" className="!text-zinc-600 hover:!text-blue-600 !text-sm !font-bold uppercase tracking-widest flex items-center !bg-transparent hover:!bg-transparent !p-0">
              {t('viewAll')} <ArrowRightOutlined className="ml-1" />
            </Button>
          </Link>
        </div>

        <Row gutter={[32, 32]}>
          {products.map((product) => (
            <Col xs={24} sm={12} lg={6} key={product.id}>
              <Link href={`/products/${product.id}`} className="group block h-full">
                <div className="h-full border border-zinc-200 bg-white overflow-hidden transition-all duration-300 hover:border-zinc-400 group-hover:shadow-lg">
                  <div className="relative h-56 w-full bg-zinc-100 border-b border-zinc-100">
                    <div className="absolute top-0 left-0 w-full h-1 bg-blue-600 z-10 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left"></div>
                    <Image
                      src={
                        product.image
                          ? (product.image.includes('/api/proxy-image')
                              ? `${product.image}&x-oss-process=image/resize,w_600`
                              : product.image)
                          : 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'600\' height=\'400\' viewBox=\'0 0 600 400\'%3E%3Crect width=\'600\' height=\'400\' fill=\'%23f0f0f0\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'Arial\' font-size=\'20\' fill=\'%23999\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENo Image%3C/text%3E%3C/svg%3E'
                      }
                      alt={getLocalizedContent(product.name, locale)}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                      unoptimized
                    />
                    <div className="absolute inset-0 bg-zinc-900/0 group-hover:bg-zinc-900/5 transition-colors duration-300"></div>
                  </div>
                  <div className="p-6">
                    <div className="flex justify-between items-start mb-2">
                         <h3 className="text-lg font-bold text-zinc-900 line-clamp-1 uppercase tracking-tight group-hover:text-blue-600 transition-colors">
                            {getLocalizedContent(product.name, locale)}
                        </h3>
                    </div>
                    
                    <div className="text-zinc-500 mb-6 font-mono text-xs leading-relaxed line-clamp-2 min-h-[2.5rem]">
                      {getLocalizedContent((product.summary || product.description) as string | Record<string, unknown>, locale)}
                    </div>
                    
                    <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
                        <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
                            MODEL-{product.id}
                        </span>
                        <div className="w-8 h-8 flex items-center justify-center bg-zinc-50 border border-zinc-200 text-zinc-400 group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white transition-all duration-300">
                             <ArrowRightOutlined className="text-xs" />
                        </div>
                    </div>
                  </div>
                </div>
              </Link>
            </Col>
          ))}
        </Row>
      </div>
    </div>
  );
}
