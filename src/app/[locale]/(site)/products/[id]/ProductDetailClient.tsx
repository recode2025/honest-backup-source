'use client';

import { useState, useEffect } from 'react';
import { Image, Button } from 'antd';
import { ShoppingCartOutlined, SafetyCertificateOutlined, CheckCircleOutlined, ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getLocalizedContent } from '@/utils/locale';
import { getOptimizedOssUrl } from '@/utils/image';
import { preloadImage } from '@/utils/image-client';
import { useOssConfig } from '@/contexts/OssConfigContext';
import { MdPreview } from 'md-editor-rt';
import 'md-editor-rt/lib/style.css';
import PageHeader from '@/components/PageHeader';

interface ProductDetail {
  id: number;
  name: string | Record<string, unknown>;
  description: string | Record<string, unknown>;
  summary?: string | Record<string, unknown>;
  image?: string | null;
  images?: string[];
  specs?: { key: string; value: string }[];
  category?: string;
  categoryRel?: {
    name: string | Record<string, unknown>;
  };
  features?: string[];
}

interface ProductDetailClientProps {
  product: ProductDetail;
  prevProduct?: { id: number; name: any } | null;
  nextProduct?: { id: number; name: any } | null;
}

export default function ProductDetailClient({ product, prevProduct, nextProduct }: ProductDetailClientProps) {
  const t = useTranslations('Products');
  const tNav = useTranslations('Navbar');
  const locale = useLocale();
  const ossConfig = useOssConfig();

  // Helper function for consistent image optimization
  const getOptimizedImage = (url: string, size?: { width?: number; height?: number; quality?: number }) => {
    return getOptimizedOssUrl(
      url,
      { format: 'webp', quality: 85, ...size },
      ossConfig.accessMode === 'direct',
      ossConfig.customDomain
    );
  };

  const allImages = product.images && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    if (allImages.length > 0) {
      preloadImage(getOptimizedImage(allImages[0], { width: 800 }));
    }
  }, [allImages, ossConfig]);

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev + 1) % allImages.length);
  };

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev - 1 + allImages.length) % allImages.length);
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">{t('productNotFound')}</h3>
          <Link href="/products">
            <Button size="large" type="primary">
              {t('backToProducts')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const productName = getLocalizedContent(product.name, locale);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.honest.ln.cn';

  // Product Schema for SEO
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: productName,
    description: getLocalizedContent(product.summary || product.description, locale),
    image: allImages.map(img => getOptimizedImage(img, { width: 800 })),
    sku: product.id.toString().padStart(4, '0'),
    category: product.categoryRel
      ? getLocalizedContent(product.categoryRel.name, locale)
      : product.category,
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/${locale}/products/${product.id}`,
      priceCurrency: 'CNY',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: 'Precision Components',
      },
    },
    ...(product.specs && product.specs.length > 0 && {
      additionalProperty: product.specs.map(spec => ({
        '@type': 'PropertyValue',
        name: spec.key,
        value: spec.value,
      })),
    }),
  };

  // Breadcrumb Schema for SEO
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: tNav('home'),
        item: baseUrl,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: tNav('products'),
        item: `${baseUrl}/${locale}/products`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: productName,
        item: `${baseUrl}/${locale}/products/${product.id}`,
      },
    ],
  };

  return (
    <div className="bg-white min-h-[100dvh] text-zinc-800">
      {/* SEO: Product and Breadcrumb Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        breadcrumbItems={[
          { title: tNav('products'), href: '/products' },
          { title: productName.length > 30 ? productName.substring(0, 30) + '...' : productName }
        ]}
        backgroundImage={allImages.length > 0 ? getOptimizedImage(allImages[0], { width: 1200, height: 600 }) : "https://images.unsplash.com/photo-1565043589221-1a6fd49745ea?auto=format&fit=crop&q=80&w=2070"}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <Link href="/products" className="inline-flex items-center text-zinc-500 hover:text-blue-600 mb-8 transition-colors group">
          <ArrowLeftOutlined className="mr-2 group-hover:-translate-x-1 transition-transform" />
          <span className="font-mono uppercase text-sm tracking-wider">Back to Products</span>
        </Link>

        {/* Main Product Section */}
        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Image Gallery */}
          <div>
            <div className="relative aspect-square bg-zinc-50 border border-zinc-200 overflow-hidden mb-4">
              <Image.PreviewGroup items={allImages.map(img => getOptimizedImage(img, { width: 1200 }))}>
                <Image
                  src={getOptimizedImage(allImages[activeImageIndex], { width: 800, height: 600 }) || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'500\' height=\'500\' viewBox=\'0 0 500 500\'%3E%3Crect width=\'500\' height=\'500\' fill=\'%23f3f4f6\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'Arial\' font-size=\'20\' fill=\'%236b7280\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENo Image%3C/text%3E%3C/svg%3E'}
                  alt={productName}
                  className="w-full h-full object-contain"
                  preview
                />
              </Image.PreviewGroup>

              {allImages.length > 1 && (
                <>
                  <button
                    onClick={handlePrevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white hover:bg-zinc-100 text-zinc-900 w-10 h-10 flex items-center justify-center transition-colors border border-zinc-300 shadow-md"
                    aria-label="Previous image"
                  >
                    <ArrowLeftOutlined />
                  </button>
                  <button
                    onClick={handleNextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white hover:bg-zinc-100 text-zinc-900 w-10 h-10 flex items-center justify-center transition-colors border border-zinc-300 shadow-md"
                    aria-label="Next image"
                  >
                    <ArrowRightOutlined />
                  </button>
                </>
              )}

              {/* Image Counter */}
              {allImages.length > 1 && (
                <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-sm text-white px-3 py-1 text-xs font-mono">
                  {activeImageIndex + 1} / {allImages.length}
                </div>
              )}
            </div>

            {allImages.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {allImages.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`aspect-square cursor-pointer overflow-hidden border-2 ${
                      idx === activeImageIndex ? 'border-blue-600' : 'border-zinc-200 hover:border-zinc-400'
                    } transition-colors`}
                  >
                    <img
                      src={getOptimizedImage(img, { width: 150, height: 150 })}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            {/* Category Badge */}
            {(product.categoryRel || product.category) && (
              <div className="mb-4">
                <span className="inline-block bg-blue-600 text-white text-xs font-semibold font-mono uppercase tracking-wider px-4 py-2">
                  {product.categoryRel
                    ? getLocalizedContent(product.categoryRel.name, locale)
                    : product.category}
                </span>
              </div>
            )}

            {/* Product Name */}
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-zinc-900 mb-3 leading-tight break-words">
              {productName}
            </h1>

            {/* Model Number */}
            <div className="flex items-center gap-4 text-zinc-500 font-mono text-sm mb-8 pb-8 border-b border-zinc-200">
              <span>Model: {product.id.toString().padStart(4, '0')}</span>
            </div>

            {/* Summary */}
            {product.summary && (
              <div className="mb-8 prose prose-zinc max-w-none">
                <MdPreview
                  modelValue={getLocalizedContent(product.summary, locale)}
                  theme="light"
                  className="!bg-transparent"
                />
              </div>
            )}

            {/* Key Specifications */}
            {product.specs && product.specs.length > 0 && (
              <div className="mb-8">
                <h3 className="text-lg font-bold text-zinc-900 mb-4 uppercase tracking-wide">
                  {t('specifications') || 'Key Specifications'}
                </h3>
                <div className="space-y-3 border border-zinc-200 divide-y divide-zinc-200">
                  {product.specs.slice(0, 6).map((spec, idx) => (
                    <div key={idx} className="flex justify-between items-center py-3 px-4 hover:bg-zinc-50 transition-colors">
                      <span className="text-sm font-medium text-zinc-600 uppercase tracking-wide">{spec.key}</span>
                      <span className="text-sm font-bold text-zinc-900">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Features */}
            <div className="flex flex-wrap items-center gap-6 text-sm mb-8">
              <div className="flex items-center text-green-600 font-semibold">
                <CheckCircleOutlined className="mr-2 text-base" />
                <span>In Stock</span>
              </div>
              <div className="flex items-center text-blue-600 font-semibold">
                <SafetyCertificateOutlined className="mr-2 text-base" />
                <span>ISO 9001</span>
              </div>
            </div>

            {/* CTA Button */}
            <Link
              href={`/contact?subject=${encodeURIComponent(productName)}`}
              className="block"
            >
              <Button
                type="primary"
                size="large"
                block
                icon={<ShoppingCartOutlined />}
                className="!h-14 !text-base !font-semibold !rounded-none !bg-zinc-900 hover:!bg-zinc-800"
              >
                {t('contactUs') || 'Request Quote'}
              </Button>
            </Link>
          </div>
        </div>

        {/* Detailed Description Section */}
        <div className="border-t border-zinc-200 pt-16 mb-16">
          <h2 className="text-2xl md:text-3xl font-bold text-zinc-900 mb-8 uppercase tracking-wide">
            {t('description') || 'Detailed Description'}
          </h2>
          <div className="prose prose-zinc prose-lg max-w-none">
            <MdPreview
              modelValue={getLocalizedContent(product.description, locale)}
              theme="light"
              className="!bg-transparent"
            />
          </div>
        </div>

        {/* Full Specifications Table */}
        {product.specs && product.specs.length > 6 && (
          <div className="border-t border-zinc-200 pt-16 mb-16">
            <h2 className="text-2xl md:text-3xl font-bold text-zinc-900 mb-8 uppercase tracking-wide">
              {t('specifications') || 'Full Specifications'}
            </h2>
            <div className="grid md:grid-cols-2 gap-px bg-zinc-200 border border-zinc-200">
              {product.specs.map((spec, idx) => (
                <div key={idx} className="bg-white p-4 hover:bg-zinc-50 transition-colors">
                  <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                    {spec.key}
                  </div>
                  <div className="text-base font-bold text-zinc-900">
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        {(prevProduct || nextProduct) && (
          <div className="border-t border-zinc-200 pt-12 flex justify-between items-center">
            {prevProduct ? (
              <Link
                href={`/products/${prevProduct.id}`}
                className="group flex items-center gap-4 text-zinc-600 hover:text-blue-600 transition-colors"
              >
                <div className="w-10 h-10 flex items-center justify-center border border-zinc-300 group-hover:border-blue-600 transition-colors">
                  <ArrowLeftOutlined />
                </div>
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">Previous</div>
                  <div className="text-sm font-bold">{getLocalizedContent(prevProduct.name, locale)}</div>
                </div>
              </Link>
            ) : <div />}

            {nextProduct ? (
              <Link
                href={`/products/${nextProduct.id}`}
                className="group flex items-center gap-4 text-zinc-600 hover:text-blue-600 transition-colors text-right"
              >
                <div>
                  <div className="text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1">Next</div>
                  <div className="text-sm font-bold">{getLocalizedContent(nextProduct.name, locale)}</div>
                </div>
                <div className="w-10 h-10 flex items-center justify-center border border-zinc-300 group-hover:border-blue-600 transition-colors">
                  <ArrowRightOutlined />
                </div>
              </Link>
            ) : <div />}
          </div>
        )}
      </div>
    </div>
  );
}
