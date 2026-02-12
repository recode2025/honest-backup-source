export const isOssImage = (url?: string | null): boolean => {
  if (!url) return false;
  return url.includes('/api/oss/proxy');
};

export const getOptimizedOssUrl = (url?: string | null) => {
  if (!url) return '';
  
  // If it's a direct OSS URL (aliyuncs.com), convert to proxy
  // Pattern: https://<bucket>.<region>.aliyuncs.com/<path>
  // or http://...
  if (url.includes('aliyuncs.com')) {
    try {
      const urlObj = new URL(url);
      // Path usually starts with /, e.g. /uploads/file.png
      // We want to convert to /api/oss/proxy/uploads/file.png
      const path = urlObj.pathname;
      // If the path already starts with /api/oss/proxy (unlikely if it has aliyuncs domain), ignore
      // Otherwise, construct proxy URL
      // We assume the path in OSS matches the path we want in proxy
      
      // Remove leading slash for cleaner concatenation if needed, but path usually has it
      // Our proxy route is /api/oss/proxy/[...path], so /api/oss/proxy/uploads/file.png works
      
      // However, we must ensure we don't double-proxy if the input is somehow weird
      // But typically aliyuncs.com implies direct access.
      
      // We need to preserve the style if it was already in the URL?
      // Usually OSS direct URLs with style use ?x-oss-process=...
      // Our proxy handles x-oss-process query param too (passed in page.tsx? no, proxy route reads it from request)
      // Wait, if we convert to string URL for <img src>, we lose query params if we just take pathname.
      // We should preserve query params if any.
      
      let proxyUrl = `/api/oss/proxy${path}`;
      if (urlObj.search) {
        proxyUrl += urlObj.search;
      }
      
      // Now treat this proxyUrl as the url for further optimization (webp appending)
      url = proxyUrl;
    } catch (e) {
      console.warn('Failed to parse OSS URL:', url, e);
      // Fallback to original url
    }
  }

  if (!isOssImage(url)) return url;
  
  // Check if it already has a style suffix
  // We assume a style suffix does NOT contain a dot (e.g. 'webp', 'thumb')
  // While filenames usually do (e.g. 'image.jpg')
  const lastDashIndex = url.lastIndexOf('-');
  if (lastDashIndex !== -1) {
    const suffix = url.substring(lastDashIndex + 1);
    if (!suffix.includes('.')) {
      // It likely already has a style, return as is
      return url;
    }
  }

  // If it's a known image format, append -webp
  if (/\.(jpg|jpeg|png)$/i.test(url)) {
    return `${url}-webp`;
  }
  
  return url;
};
