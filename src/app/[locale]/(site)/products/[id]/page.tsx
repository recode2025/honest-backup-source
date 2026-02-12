import { Metadata } from 'next';
import ProductDetailClient from './ProductDetailClient';
import { prisma } from '@/lib/prisma';
import { getLocalizedContent } from '@/utils/locale';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  
  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
    });

    if (!product) {
      return {
        title: 'Product Not Found',
      };
    }

    const nameContent =
      typeof product.name === 'string'
        ? product.name
        : product.name && typeof product.name === 'object' && !Array.isArray(product.name)
          ? product.name
          : '';
    const descriptionContent =
      typeof product.description === 'string'
        ? product.description
        : product.description && typeof product.description === 'object' && !Array.isArray(product.description)
          ? product.description
          : '';
    const title = getLocalizedContent(nameContent, locale);
    
    return {
      title,
      description: typeof descriptionContent === 'string'
        ? descriptionContent.slice(0, 160)
        : getLocalizedContent(descriptionContent, locale).slice(0, 160),
    };
  } catch (error) {
    console.error(error);
    return {
      title: 'Product Detail',
    };
  }
}

export default async function ProductDetailPage(props: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await props.params;
  const product = await prisma.product.findUnique({ 
    where: { id: Number(id) } 
  });

  if (!product) {
    return <div>Product Not Found</div>;
  }

  const nameContent =
    typeof product.name === 'string'
      ? product.name
      : product.name && typeof product.name === 'object' && !Array.isArray(product.name)
        ? product.name
        : '';
  const descriptionContent =
    typeof product.description === 'string'
      ? product.description
      : product.description && typeof product.description === 'object' && !Array.isArray(product.description)
        ? product.description
        : '';
  const productAny = product as any;
  const summaryContent =
    typeof productAny.summary === 'string'
      ? productAny.summary
      : productAny.summary && typeof productAny.summary === 'object' && !Array.isArray(productAny.summary)
        ? (productAny.summary as Record<string, unknown>)
        : undefined;

  const specs = Array.isArray(product.specs)
    ? product.specs.filter(
        (spec): spec is { key: string; value: string } =>
          !!spec &&
          typeof spec === 'object' &&
          !Array.isArray(spec) &&
          'key' in spec &&
          'value' in spec &&
          typeof spec.key === 'string' &&
          typeof spec.value === 'string'
      )
    : undefined;
  const features = Array.isArray(product.features)
    ? product.features.filter((feature): feature is string => typeof feature === 'string')
    : undefined;

  return (
    <ProductDetailClient 
      product={{
        ...product,
        description: descriptionContent,
        summary: summaryContent,
        specs,
        features,
        name: nameContent
      }} 
    />
  );
}
