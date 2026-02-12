'use client';

import { useState } from 'react';
import { Typography, Row, Col, Tabs, Tag, Image, Descriptions, Breadcrumb, Divider } from 'antd';
import { ShoppingCartOutlined, SafetyCertificateOutlined, CheckCircleOutlined, HomeOutlined, ExperimentOutlined, ThunderboltOutlined, FileTextOutlined, ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { getLocalizedContent } from '@/utils/locale';
import { getOptimizedOssUrl, isOssImage } from '@/utils/image';
import { MdPreview } from 'md-editor-rt';
import 'md-editor-rt/lib/style.css';
import PageHeader from '@/components/PageHeader';

const { Title, Paragraph, Text } = Typography;

interface ProductDetail {
  id: number;
  name: string | Record<string, unknown>;
  description: string | Record<string, unknown>;
  summary?: string | Record<string, unknown>;
  image?: string | null;
  images?: string[];
  specs?: { key: string; value: string }[];
  category?: string;
  features?: string[];
}

interface ProductDetailClientProps {
  product: ProductDetail;
  prevProduct?: { id: number; name: any } | null;
  nextProduct?: { id: number; name: any } | null;
}

export default function ProductDetailClient({ product, prevProduct, nextProduct }: ProductDetailClientProps) {
  const t = useTranslations('Products');
  const locale = useLocale();

  const [activeImage, setActiveImage] = useState<string | null>(null);

  const allImages = product.images && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (allImages.length <= 1) return;
    
    const currentSrc = activeImage || allImages[0];
    const currentIndex = allImages.indexOf(currentSrc!);
    const nextIndex = (currentIndex + 1) % allImages.length;
    setActiveImage(allImages[nextIndex]);
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (allImages.length <= 1) return;

    const currentSrc = activeImage || allImages[0];
    const currentIndex = allImages.indexOf(currentSrc!);
    const prevIndex = (currentIndex - 1 + allImages.length) % allImages.length;
    setActiveImage(allImages[prevIndex]);
  };

  if (!product) {
    return (
      <div className="py-24 text-center">
        <Title level={3}>{t('productNotFound')}</Title>
        <Link href="/products" className="inline-block h-8 px-4 py-1 text-sm bg-blue-600 text-white hover:bg-blue-700 hover:text-white rounded transition-colors leading-6">
          {t('backToProducts')}
        </Link>
      </div>
    );
  }

  const items = [
    {
      key: '1',
      label: <span className="text-lg font-bold uppercase tracking-wide"><FileTextOutlined /> {t('description')}</span>,
      children: (
        <div className="prose max-w-none bg-white p-8 border border-zinc-200 shadow-sm">
            <MdPreview modelValue={getLocalizedContent(product.description, locale)} editorId="preview-only" />
        </div>
      ),
    },
    ...(Array.isArray(product.specs) && product.specs.length > 0 ? [{
      key: '2',
      label: <span className="text-lg font-bold uppercase tracking-wide"><ExperimentOutlined /> {t('specifications')}</span>,
      children: (
        <div className="bg-white border border-zinc-200 shadow-sm overflow-x-auto">
            <div className="px-6 py-4 bg-zinc-50 border-b border-zinc-200">
                <h3 className="text-zinc-800 font-bold uppercase tracking-wider text-sm m-0">Technical Parameters</h3>
            </div>
          <table className="min-w-full divide-y divide-zinc-200">
            <tbody className="divide-y divide-zinc-200">
              {product.specs.map((spec: { key: string; value: string }, idx: number) => (
                <tr key={idx} className="hover:bg-zinc-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-zinc-600 w-1/3 bg-zinc-50/50 border-r border-zinc-100 uppercase tracking-tight">
                    {spec.key}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-zinc-900 font-mono">
                    {spec.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    }] : [])
  ];

  return (
    <div className="bg-white min-h-[100dvh] pb-20">
      {/* Industrial Breadcrumb Header */}
      <div className="bg-white text-zinc-900 py-4 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Breadcrumb
                items={[
                    { title: <Link href="/" className="!text-zinc-500 hover:!text-blue-600 transition-colors"><HomeOutlined /></Link> },
                    { title: <Link href="/products" className="!text-zinc-500 hover:!text-blue-600 uppercase font-bold tracking-wider transition-colors">{t('title')}</Link> },
                    { title: <span className="!text-zinc-900 font-bold tracking-wide">{getLocalizedContent(product.name, locale)}</span> }
                ]}
                separator={<span className="text-zinc-400 font-bold">/</span>}
            />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Row gutter={[{ xs: 16, sm: 24, md: 32, lg: 64 }, 48]}>
          {/* Left Column: Image */}
          <Col xs={24} lg={14} md={12}>
            <div className="relative group">
                <div className="absolute -inset-2 bg-gradient-to-r from-zinc-200 to-zinc-100 rounded-sm transform rotate-1 group-hover:rotate-0 transition-transform duration-500"></div>
                <div className="relative bg-white p-2 border border-zinc-300 shadow-xl">
                    <div className="relative overflow-hidden bg-zinc-50 border border-zinc-200 aspect-[4/3] flex items-center justify-center">
                        {allImages.length > 1 && (
                            <>
                                <button 
                                    onClick={handlePrevImage}
                                    className="absolute left-4 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-zinc-900 w-10 h-10 flex items-center justify-center rounded-full shadow-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 border border-zinc-200"
                                    aria-label="Previous Image"
                                >
                                    <ArrowLeftOutlined />
                                </button>
                                <button 
                                    onClick={handleNextImage}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 z-10 bg-white/80 hover:bg-white text-zinc-900 w-10 h-10 flex items-center justify-center rounded-full shadow-lg transition-all opacity-100 md:opacity-0 md:group-hover:opacity-100 border border-zinc-200"
                                    aria-label="Next Image"
                                >
                                    <ArrowRightOutlined />
                                </button>
                            </>
                        )}
                        <Image.PreviewGroup items={allImages.map(img => getOptimizedOssUrl(img))}>
                            <Image
                                src={getOptimizedOssUrl(activeImage || allImages[0]) || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'500\' height=\'500\' viewBox=\'0 0 500 500\'%3E%3Crect width=\'500\' height=\'500\' fill=\'%23f4f4f5\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'monospace\' font-weight=\'bold\' font-size=\'24\' fill=\'%23a1a1aa\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENO IMAGE%3C/text%3E%3C/svg%3E'}
                                alt={getLocalizedContent(product.name, locale)}
                                className="w-full h-full object-contain object-center p-4"
                                width="100%"
                                height="100%"
                                preview={{
                                    mask: <div className="text-white text-sm font-bold uppercase tracking-widest"><ThunderboltOutlined /> Zoom View</div>
                                }}
                            />
                        </Image.PreviewGroup>
                    </div>
                    {allImages.length > 1 && (
                        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mt-2">
                            {allImages.map((img, idx) => {
                                const isActive = activeImage ? activeImage === img : idx === 0;
                                return (
                                    <div 
                                        key={idx} 
                                        className={`cursor-pointer border-2 aspect-square overflow-hidden ${isActive ? 'border-blue-600' : 'border-transparent hover:border-zinc-300'} transition-colors`}
                                        onClick={() => setActiveImage(img)}
                                    >
                                         <img 
                                            src={getOptimizedOssUrl(img)} 
                                            alt={`Thumbnail ${idx + 1}`}
                                            className="w-full h-full object-cover" 
                                         />
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
          </Col>

          {/* Right Column: Info */}
          <Col xs={24} lg={10} md={12}>
            <div className="flex flex-col h-full">
              <div className="border-l-4 border-blue-600 pl-6 mb-8">
                {product.category && (
                    <span className="inline-block bg-zinc-100 text-zinc-600 text-xs font-bold px-2 py-1 mb-2 uppercase tracking-wider border border-zinc-200">
                        {product.category}
                    </span>
                )}
                <h1 className="text-3xl md:text-4xl font-black text-zinc-900 uppercase tracking-tight leading-tight m-0 break-words">
                    {getLocalizedContent(product.name, locale)}
                </h1>
                <div className="mt-2 text-zinc-500 font-mono text-sm">
                    MODEL: {`MFG-${product.id.toString().padStart(4, '0')}`}
                </div>
              </div>
              
              <div className="bg-zinc-50 border border-zinc-200 p-6 mb-8 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
                    <SafetyCertificateOutlined className="text-6xl" />
                 </div>
                 <h3 className="text-sm font-bold text-zinc-900 uppercase tracking-widest mb-4 border-b border-zinc-200 pb-2">
                    Product Overview
                 </h3>
                 <div className="text-zinc-600 leading-relaxed text-sm">
                     <MdPreview modelValue={getLocalizedContent(product.summary || product.description, locale)} editorId="preview-summary" />
                 </div>
              </div>

              {/* Key Specs Highlights */}
              {product.specs && product.specs.length > 0 && (
                  <div className="grid grid-cols-2 gap-4 mb-8">
                      {product.specs.slice(0, 4).map((spec, idx) => (
                          <div key={idx} className="border border-zinc-200 p-3 bg-white">
                              <div className="text-xs text-zinc-400 uppercase font-bold mb-1">{spec.key}</div>
                              <div className="text-sm font-mono text-zinc-800 font-bold truncate">{spec.value}</div>
                          </div>
                      ))}
                  </div>
              )}

              <div className="mt-auto">
                <div className="flex items-center gap-6 mb-8 border-t border-zinc-100 pt-6">
                    <div className="flex items-center text-zinc-700 font-medium text-sm">
                        <CheckCircleOutlined className="mr-2 text-green-600" /> 
                        <span className="uppercase tracking-wide text-xs font-bold">In Stock</span>
                    </div>
                    <div className="flex items-center text-zinc-700 font-medium text-sm">
                        <SafetyCertificateOutlined className="mr-2 text-blue-600" /> 
                        <span className="uppercase tracking-wide text-xs font-bold">ISO 9001:2015</span>
                    </div>
                </div>

                <Link 
                  href={`/contact?subject=${encodeURIComponent(getLocalizedContent(product.name, locale))}`}
                  className="group w-full h-14 bg-zinc-900 text-white hover:bg-blue-600 flex items-center justify-between px-8 transition-all duration-300 shadow-lg hover:shadow-blue-900/20"
                >
                  <span className="font-bold uppercase tracking-widest text-sm flex items-center">
                    <ShoppingCartOutlined className="mr-3 text-lg" />
                    {t('contactUs') || 'Request Quote'}
                  </span>
                  <span className="bg-white/10 p-2 group-hover:bg-white/20 transition-colors">
                    <ThunderboltOutlined />
                  </span>
                </Link>
                <div className="mt-3 text-center">
                    <span className="text-xs text-zinc-400">Professional technical support available 24/7</span>
                </div>
              </div>
            </div>
          </Col>
        </Row>

        <Divider className="my-16 border-zinc-200" />

        <div className="bg-zinc-50 border border-zinc-200 p-1">
          <Tabs 
            defaultActiveKey="1" 
            items={items} 
            size="large" 
            type="card"
            className="industrial-tabs"
            tabBarStyle={{ margin: 0, background: '#f4f4f5', borderBottom: '1px solid #e4e4e7' }}
          />
        </div>
      </div>
      
      <style jsx global>{`
        .industrial-tabs .ant-tabs-tab {
            background: transparent !important;
            border: none !important;
            border-right: 1px solid #e4e4e7 !important;
            border-radius: 0 !important;
            margin: 0 !important;
            padding: 16px 24px !important;
            font-family: monospace;
            text-transform: uppercase;
            color: #71717a !important;
            transition: all 0.2s;
        }
        .industrial-tabs .ant-tabs-tab-active {
            background: white !important;
            color: #2563eb !important;
            font-weight: bold;
            border-top: 2px solid #2563eb !important;
        }
        .industrial-tabs .ant-tabs-content {
            background: white;
            padding: 24px;
        }
      `}</style>
      
              {/* Navigation */}
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
                <div className="border-t border-zinc-200 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
                    {prevProduct ? (
                        <Link href={`/products/${prevProduct.id}`} className="group flex items-center text-zinc-600 hover:text-blue-600 transition-colors w-full sm:w-auto justify-start">
                            <ArrowLeftOutlined className="mr-3 text-lg group-hover:-translate-x-1 transition-transform" />
                            <div className="flex flex-col items-start overflow-hidden">
                                <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Previous</span>
                                <span className="font-bold text-sm truncate max-w-[200px]">{getLocalizedContent(prevProduct.name, locale)}</span>
                            </div>
                        </Link>
                    ) : <div className="hidden sm:block" />}

                    {nextProduct ? (
                        <Link href={`/products/${nextProduct.id}`} className="group flex items-center text-zinc-600 hover:text-blue-600 transition-colors w-full sm:w-auto justify-end text-right">
                            <div className="flex flex-col items-end overflow-hidden">
                                <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Next</span>
                                <span className="font-bold text-sm truncate max-w-[200px]">{getLocalizedContent(nextProduct.name, locale)}</span>
                            </div>
                            <ArrowRightOutlined className="ml-3 text-lg group-hover:translate-x-1 transition-transform" />
                        </Link>
                    ) : <div className="hidden sm:block" />}
                </div>
              </div>
    </div>
  );
}
