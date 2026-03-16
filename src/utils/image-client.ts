'use client';

// Client-side image utilities
export const preloadImage = (url: string) => {
  if (typeof window === 'undefined') return;

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = url;
  document.head.appendChild(link);
};

// Batch preload images
export const preloadImages = (urls: string[]) => {
  urls.forEach(url => preloadImage(url));
};