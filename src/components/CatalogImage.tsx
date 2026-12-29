'use client';

import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { useOssConfig } from '@/contexts/OssConfigContext';
import { getOptimizedOssUrl } from '@/utils/image';

type CatalogImageProps = {
  src?: string | null;
  alt: string;
  width: number;
  sizes: string;
  className?: string;
  preload?: boolean;
};

export default function CatalogImage({ src, alt, width, sizes, className, preload }: CatalogImageProps) {
  const { accessMode, customDomain } = useOssConfig();
  const [failed, setFailed] = useState('');
  const url = getOptimizedOssUrl(src, { width, quality: 85 }, accessMode === 'direct', customDomain);

  if (!url || failed === url) {
    return (
      <span className="absolute inset-0 grid place-items-center bg-muted text-muted-foreground"
        role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <ImageOff className="size-7" aria-hidden />
      </span>
    );
  }

  return (
    <Image
      fill
      src={url}
      alt={alt}
      sizes={sizes}
      className={className ?? 'object-cover'}
      preload={preload}
      onError={() => setFailed(url)}
      unoptimized
    />
  );
}
