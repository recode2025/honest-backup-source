'use client';

import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Card, Row, Col, Skeleton, Empty } from 'antd';
import { ArrowRightOutlined, RightOutlined, DownOutlined } from '@ant-design/icons';
import { useState, useEffect } from 'react';
import { getLocalizedContent, MultiLangValue } from '@/utils/locale';
import { getOptimizedOssUrl } from '@/utils/image';
import { useOssConfig } from '@/contexts/OssConfigContext';
import PageHeader from '@/components/PageHeader';
import Image from 'next/image';

interface ProductItem {
  id: number;
  name: MultiLangValue;
  image?: string;
  order?: number;
  description?: MultiLangValue;
  summary?: MultiLangValue;
}

interface CategoryItem {
    id: number;
    name: MultiLangValue;
    slug: string;
    parentId?: number | null;
    children?: CategoryItem[];
    _count?: { products: number };
}

export default function ProductsClient({ siteConfig }: { siteConfig?: Record<string, string> }) {
  const t = useTranslations('Products');
  const tNav = useTranslations('Navbar');
  const locale = useLocale();
  const ossConfig = useOssConfig();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);

  const toggleExpand = (id: number) => {
    setExpandedIds(prev => 
        prev.includes(id) ? prev.filter(k => k !== id) : [...prev, id]
    );
  };

  // Fetch categories
  useEffect(() => {
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
            // Build tree
            const items = data.data as CategoryItem[];
            const map = new Map<number, CategoryItem>();
            items.forEach(item => map.set(item.id, { ...item, children: [] }));
            const roots: CategoryItem[] = [];
            items.forEach(item => {
                if (item.parentId && map.has(item.parentId)) {
                    map.get(item.parentId)!.children!.push(map.get(item.id)!);
                } else {
                    roots.push(map.get(item.id)!);
                }
            });
            setCategories(roots);
        }
      });
  }, []);

  // Fetch products
  useEffect(() => {
    setLoading(true);
    const url = selectedCategoryId 
        ? `/api/products?categoryId=${selectedCategoryId}` 
        : '/api/products';

    fetch(url)
      .then((res) => res.json())
      .then((data: { success: boolean; data: ProductItem[] }) => {
        if (data.success && Array.isArray(data.data)) {
            // Sort by order if available
            const sorted = data.data.sort((a, b) => (a.order || 0) - (b.order || 0));
            setProducts(sorted);
        }
      })
      .finally(() => setLoading(false));
  }, [selectedCategoryId]);

  return (
    <div className="bg-zinc-50 min-h-[100dvh]">
      <PageHeader 
        title={t('title')} 
        subtitle={t('featuredTitle')}
        breadcrumbItems={[
          { title: tNav('products') }
        ]}
        backgroundImage={siteConfig?.hero_products_bg || "https://images.unsplash.com/photo-1565043589221-1a6fd9ae45c7?fm=webp&fit=crop&q=80&w=2070"}
      />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
            <div className="w-full lg:w-64 flex-shrink-0">
                <div className="bg-white border border-zinc-200 p-0 sticky top-24 shadow-sm">
                    <h3 className="text-base font-bold text-white bg-zinc-800 px-5 py-4 uppercase tracking-wide">
                        {locale === 'zh' ? '产品分类' : 'Categories'}
                    </h3>
                    <ul className="p-2 space-y-1 bg-zinc-50">
                        <li>
                            <button 
                                onClick={() => setSelectedCategoryId(null)}
                                className={`w-full text-left px-4 py-3 border-l-2 transition-all duration-200 flex items-center justify-between group ${selectedCategoryId === null ? 'bg-white border-blue-600 text-blue-700 shadow-sm' : 'border-transparent text-zinc-600 hover:bg-white hover:text-zinc-900'}`}
                            >
                                <span className="font-medium">{locale === 'zh' ? '全部产品' : 'All Products'}</span>
                                {selectedCategoryId === null && <RightOutlined className="text-xs" />}
                            </button>
                        </li>
                        {categories.map(cat => {
                            const hasChildren = cat.children && cat.children.length > 0;
                            const isExpanded = expandedIds.includes(cat.id);
                            return (
                                <li key={cat.id}>
                                    <div 
                                        className={`w-full px-4 py-3 border-l-2 transition-all duration-200 flex items-center justify-between group cursor-pointer ${selectedCategoryId === cat.id ? 'bg-white border-blue-600 text-blue-700 shadow-sm' : 'border-transparent text-zinc-600 hover:bg-white hover:text-zinc-900'}`}
                                        onClick={() => {
                                            setSelectedCategoryId(cat.id);
                                            if (hasChildren && !isExpanded) {
                                                toggleExpand(cat.id);
                                            }
                                        }}
                                    >
                                        <span className="font-medium flex-1">{getLocalizedContent(cat.name, locale)}</span>
                                        <div className="flex items-center gap-2">
                                            {selectedCategoryId !== cat.id && cat._count && cat._count.products > 0 && (
                                                <span className="text-xs bg-zinc-200 text-zinc-500 px-1.5 py-0.5 rounded-sm font-mono group-hover:bg-zinc-300 transition-colors">
                                                    {cat._count.products}
                                                </span>
                                            )}
                                            {hasChildren ? (
                                                <div 
                                                    className="p-1 -mr-2 text-zinc-400 hover:text-zinc-600"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleExpand(cat.id);
                                                    }}
                                                >
                                                    {isExpanded ? <DownOutlined className="text-xs" /> : <RightOutlined className="text-xs" />}
                                                </div>
                                            ) : (
                                                selectedCategoryId === cat.id && <RightOutlined className="text-xs" />
                                            )}
                                        </div>
                                    </div>
                                    {hasChildren && isExpanded && (
                                        <ul className="mt-1 space-y-1 pl-4 border-l-2 border-zinc-200 ml-4 mb-2">
                                            {cat.children!.map(child => (
                                                <li key={child.id}>
                                                    <button
                                                        onClick={() => setSelectedCategoryId(child.id)}
                                                        className={`w-full text-left px-3 py-2 transition-all duration-200 flex items-center justify-between text-sm ${selectedCategoryId === child.id ? 'text-blue-600 font-bold bg-zinc-100' : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'}`}
                                                    >
                                                        <span>{getLocalizedContent(child.name, locale)}</span>
                                                        {selectedCategoryId === child.id && <RightOutlined className="text-[10px]" />}
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1">
                {loading ? (
                <Row gutter={[24, 24]}>
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Col xs={24} sm={12} lg={8} key={i}>
                        <Card className="h-full flex flex-col rounded-3xl border border-zinc-200 shadow-sm overflow-hidden" cover={
                        <div className="aspect-square w-full bg-zinc-100 animate-pulse flex items-center justify-center overflow-hidden">
                            <div className="flex items-center justify-center w-full h-full bg-zinc-100">
                            <Skeleton.Image active={false} className="opacity-50 scale-150" />
                            </div>
                        </div>
                        }>
                        <Skeleton active paragraph={{ rows: 2 }} title={{ width: '70%' }} />
                        <div className="mt-auto pt-4 flex justify-end">
                            <Skeleton.Button active size="small" style={{ width: 60 }} />
                        </div>
                        </Card>
                    </Col>
                    ))}
                </Row>
                ) : products.length > 0 ? (
                <Row gutter={[24, 24]}>
                    {products.map((product) => (
                    <Col xs={24} sm={12} lg={8} key={product.id}>
                        <Link href={`/products/${product.id}`} className="block h-full group">
                        <Card
                            hoverable
                            cover={
                            <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-200 border-b border-zinc-200">
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 z-10 transition-opacity duration-300 group-hover:opacity-100"></div>
                                <Image
                                alt={getLocalizedContent(product.name, locale)}
                                src={
                                    product.image
                                    ? getOptimizedOssUrl(
                                        product.image,
                                        { width: 600, height: 450, format: 'webp', quality: 85 },
                                        ossConfig.accessMode === 'direct',
                                        ossConfig.customDomain
                                      )
                                    : 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'300\' height=\'300\' viewBox=\'0 0 300 300\'%3E%3Crect width=\'300\' height=\'300\' fill=\'%23e4e4e7\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'Arial\' font-size=\'20\' fill=\'%2371717a\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENo Image%3C/text%3E%3C/svg%3E'
                                }
                                fill
                                className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
                                sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                                unoptimized
                            />
                            </div>
                            }
                            className="h-full flex flex-col rounded-none border border-zinc-300 shadow-none hover:shadow-lg transition-all duration-300 overflow-hidden bg-white group-hover:border-zinc-400"
                            styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', padding: '1.25rem' } }}
                        >
                            <Card.Meta
                            title={<div className="mb-3">
                                <h3 className="font-bold text-lg text-zinc-800 group-hover:text-blue-700 transition-colors line-clamp-1 uppercase tracking-tight" title={getLocalizedContent(product.name, locale)}>
                                    {getLocalizedContent(product.name, locale)}
                                </h3>
                                <div className="h-0.5 w-8 bg-zinc-300 mt-2 group-hover:bg-blue-600 transition-colors"></div>
                            </div>}
                            description={
                                <div className="mt-1">
                                <p className="text-sm text-zinc-500 line-clamp-2 h-10 leading-relaxed font-mono">
                                    {getLocalizedContent(product.summary || product.description, locale) || (locale === 'zh' ? '暂无描述' : 'No description')}
                                </p>
                                </div>
                            }
                            />
                            <div className="mt-auto pt-5 flex items-center justify-between border-t border-zinc-100 mt-4">
                                <span className="text-xs font-mono text-zinc-400 uppercase tracking-wider">
                                    {locale === 'zh' ? '查看详情' : 'VIEW DETAILS'}
                                </span>
                                <span className="text-zinc-900 group-hover:text-blue-600 inline-flex items-center justify-center w-8 h-8 border border-zinc-200 group-hover:border-blue-600 transition-colors rounded-sm bg-zinc-50 group-hover:bg-blue-50">
                                    <ArrowRightOutlined className="text-xs" />
                                </span>
                            </div>
                        </Card>
                        </Link>
                    </Col>
                    ))}
                </Row>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-zinc-200">
                        <Empty 
                            description={
                                <span className="text-zinc-400">
                                    {locale === 'zh' ? '该分类下暂无产品' : 'No products found in this category'}
                                </span>
                            } 
                            image={Empty.PRESENTED_IMAGE_SIMPLE} 
                        />
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}
