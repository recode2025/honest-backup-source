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
          // Take first 8 active products
          setProducts(data.data.filter((p: Product) => p.status === 'active').slice(0, 8));
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="w-full bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className="flex items-center justify-between mb-8">
                <Skeleton.Input active size="large" style={{ width: 220 }} />
                <Skeleton.Button active size="default" />
            </div>
            <Row gutter={[24, 24]}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                    <Col xs={24} sm={12} md={8} lg={6} key={i}>
                      <div className="h-full bg-white rounded-lg border border-gray-200 overflow-hidden shadow">
                        <div className="aspect-square w-full bg-gray-100 animate-pulse flex items-center justify-center rounded-t-lg">
                          <Skeleton.Image active={false} />
                        </div>
                        <div className="p-4">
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
    <div className="w-full bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {t('featuredTitle')}
          </h2>
          <Link href="/products">
            <Button size="large" type="primary">
              {t('viewAll')} <RightOutlined />
            </Button>
          </Link>
        </div>

        {/* Product Grid */}
        <Row gutter={[24, 24]}>
          {products.map((product) => (
            <Col xs={24} sm={12} md={8} lg={6} key={product.id}>
              <Link href={`/products/${product.id}`} className="group block h-full">
                <div className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow h-full flex flex-col">
                  {/* Image */}
                  <div className="relative w-full aspect-square bg-gray-100 rounded-t-lg overflow-hidden">
                    <Image
                      src={
                        product.image
                          ? (product.image.includes('/api/proxy-image')
                              ? `${product.image}&x-oss-process=image/resize,w_400,h_400`
                              : product.image)
                          : 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'400\' height=\'400\' viewBox=\'0 0 400 400\'%3E%3Crect width=\'400\' height=\'400\' fill=\'%23f3f4f6\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'Arial\' font-size=\'16\' fill=\'%236b7280\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENo Image%3C/text%3E%3C/svg%3E'
                      }
                      alt={getLocalizedContent(product.name, locale)}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                      unoptimized
                    />
                  </div>

                  {/* Content */}
                  <div className="flex-1 flex flex-col p-4">
                    <h3 className="text-base font-semibold text-gray-900 line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors min-h-[3rem]">
                      {getLocalizedContent(product.name, locale)}
                    </h3>

                    <p className="text-sm text-gray-600 line-clamp-2 mb-3 flex-1">
                      {getLocalizedContent((product.summary || product.description) as string | Record<string, unknown>, locale)}
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <span className="text-xs text-gray-400">
                        #{String(product.id).padStart(4, '0')}
                      </span>
                      <ArrowRightOutlined className="text-blue-600 group-hover:translate-x-1 transition-transform" />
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
