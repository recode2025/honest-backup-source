'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { getOptimizedOssUrl, ImageSize } from '@/utils/image';

interface OptimizedImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  sizes?: string;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
  loading?: 'lazy' | 'eager';
  blurDataURL?: string;
  placeholder?: 'blur' | 'empty';
  onLoad?: () => void;
  onError?: () => void;
}

export default function OptimizedImage({
  src,
  alt,
  width,
  height,
  fill = false,
  className = '',
  sizes,
  priority = false,
  unoptimized = false,
  quality = 75,
  loading = 'lazy',
  blurDataURL,
  placeholder = 'empty',
  onLoad,
  onError
}: OptimizedImageProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [optimizedSrc, setOptimizedSrc] = useState('');
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fallbackSrc = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'300\' height=\'300\' viewBox=\'0 0 300 300\'%3E%3Crect width=\'300\' height=\'300\' fill=\'%23f4f4f5\'/%3E%3Ctext x=\'50%25\' y=\'50%25\' font-family=\'monospace\' font-weight=\'bold\' font-size=\'20\' fill=\'%23a1a1aa\' dominant-baseline=\'middle\' text-anchor=\'middle\'%3ENO IMAGE%3C/text%3E%3C/svg%3E';

  useEffect(() => {
    if (!src) {
      setOptimizedSrc(fallbackSrc);
      setIsLoading(false);
      return;
    }

    // Optimize the image URL
    const size: ImageSize = {};
    if (width) size.width = width;
    if (height) size.height = height;
    size.quality = quality;
    
    const optimized = getOptimizedOssUrl(src, size);
    setOptimizedSrc(optimized);

    // Preload if priority
    if (priority && typeof window !== 'undefined' && optimized) {
      const link = document.createElement('link');
      link.rel = 'preload';
      link.as = 'image';
      link.href = optimized;
      document.head.appendChild(link);
    }
  }, [src, width, height, quality, priority]);

  const handleLoad = () => {
    setIsLoading(false);
    onLoad?.();
  };

  const handleError = () => {
    // If we are already using fallback, then it's a real error
    if (optimizedSrc === fallbackSrc) {
      setIsLoading(false);
      setHasError(true);
      onError?.();
      return;
    }

    // Try switching to fallback
    setOptimizedSrc(fallbackSrc);
    // Note: We don't set isLoading(false) here because the fallback image 
    // will trigger its own onLoad (success) or onError (failure) event.
  };

  if (hasError) {
    return (
      <div 
        className={`bg-zinc-100 border border-zinc-200 flex items-center justify-center ${fill ? 'w-full h-full' : ''}`}
        style={!fill ? { width, height } : undefined}
      >
        <div className="text-center p-4">
          <div className="text-zinc-400 text-sm">图片加载失败</div>
        </div>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef}
      className={`relative ${fill ? 'w-full h-full' : ''}`}
      style={!fill ? { width, height } : undefined}
    >
      {/* Loading Skeleton */}
      {isLoading && (
        <div className="absolute inset-0 bg-zinc-100 animate-pulse z-10">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
        </div>
      )}

      {/* Actual Image */}
      <Image
        src={optimizedSrc || src || fallbackSrc}
        alt={alt}
        width={!fill ? width : undefined}
        height={!fill ? height : undefined}
        fill={fill}
        className={`${className} transition-opacity duration-300 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
        sizes={sizes}
        priority={priority}
        unoptimized={unoptimized}
        loading={loading}
        blurDataURL={blurDataURL}
        placeholder={placeholder}
        onLoad={handleLoad}
        onError={handleError}
        ref={imageRef}
      />
    </div>
  );
}
