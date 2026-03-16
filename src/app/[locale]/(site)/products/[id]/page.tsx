import { Metadata } from 'next';
import ProductDetailClient from './ProductDetailClient';
import { prisma } from '@/lib/prisma';
import { getLocalizedContent } from '@/utils/locale';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.honest.ln.cn';

  try {
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
      include: {
        categoryRel: true
      }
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
    const description = typeof descriptionContent === 'string'
      ? descriptionContent.slice(0, 160)
      : getLocalizedContent(descriptionContent, locale).slice(0, 160);

    const productUrl = `${baseUrl}/${locale}/products/${id}`;
    const imageUrl = product.image || (product.images && product.images.length > 0 ? product.images[0] : `${baseUrl}/default-product.jpg`);

    return {
      title,
      description,
      alternates: {
        canonical: productUrl,
        languages: {
          'en': `${baseUrl}/en/products/${id}`,
          'zh': `${baseUrl}/zh/products/${id}`,
          'ja': `${baseUrl}/ja/products/${id}`,
        },
      },
      openGraph: {
        type: 'website',
        locale: locale,
        url: productUrl,
        title,
        description,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [imageUrl],
      },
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
    where: { id: Number(id) },
    include: {
      categoryRel: true
    }
  });

  if (!product) {
    return <div>Product Not Found</div>;
  }

  // Get previous and next products (by id)
  const prevProduct = await prisma.product.findFirst({
    where: {
      id: { lt: Number(id) },
      status: 'active'
    },
    orderBy: { id: 'desc' },
    select: { id: true, name: true }
  });

  const nextProduct = await prisma.product.findFirst({
    where: {
      id: { gt: Number(id) },
      status: 'active'
    },
    orderBy: { id: 'asc' },
    select: { id: true, name: true }
  });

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
        id: product.id,
        name: nameContent,
        description: descriptionContent,
        summary: summaryContent,
        image: product.image,
        images: product.images,
        specs,
        category: product.category ?? undefined,
        categoryRel: product.categoryRel ? { name: product.categoryRel.name as any } : undefined,
        features,
      }}
      prevProduct={prevProduct}
      nextProduct={nextProduct}
    />
  );
}
