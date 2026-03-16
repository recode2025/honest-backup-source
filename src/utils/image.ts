// Image utility functions for OSS optimization and management

function isOssImage(url?: string | null): boolean {
  if (!url) return false;
  return url.includes('/api/oss/proxy');
}

interface ImageSize {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'jpeg' | 'png';
}

function getOptimizedOssUrl(
  url?: string | null,
  size?: ImageSize,
  useDirectAccess: boolean = true,
  customDomain?: string
): string {
  if (!url) return '';

  // FIRST: Handle proxy URLs - convert to direct OSS if configured for direct access
  if (url.includes('/api/oss/proxy/') && useDirectAccess) {
    // Extract the object path from proxy URL: /api/oss/proxy/uploads/xxx.png -> uploads/xxx.png
    const objectPath = url.replace(/.*\/api\/oss\/proxy\//, '');

    // Build direct OSS URL
    if (customDomain) {
      // Use custom domain (CDN/DCDN)
      url = `${customDomain.replace(/\/$/, '')}/${objectPath}`;
    } else {
      // Use default OSS domain - using your bucket config
      url = `https://resor-honest.oss-cn-beijing.aliyuncs.com/${objectPath}`;
    }

    console.log('Converted proxy URL to direct OSS:', url); // Debug log
  }

  // SECOND: Handle direct OSS URLs (aliyuncs.com)
  if (url.includes('aliyuncs.com')) {
    // If using custom domain, replace the OSS domain
    let finalUrl = url;
    if (useDirectAccess && customDomain) {
      try {
        const urlObj = new URL(url);
        const path = urlObj.pathname + urlObj.search + urlObj.hash;
        finalUrl = customDomain.replace(/\/$/, '') + path;
      } catch (e) {
        console.warn('Failed to apply custom domain:', e);
      }
    }

    if (useDirectAccess) {
      // Apply OSS image processing
      if (size) {
        const { width, height, quality = 75, format = 'webp' } = size;
        let processCommand = `image/format,${format}`;

        if (width && height) {
          processCommand += `/resize,m_fill,w_${width},h_${height}`;
        } else if (width) {
          processCommand += `/resize,w_${width}`;
        } else if (height) {
          processCommand += `/resize,h_${height}`;
        }

        processCommand += `/quality,q_${quality}`;

        const separator = finalUrl.includes('?') ? '&' : '?';
        return `${finalUrl}${separator}x-oss-process=${encodeURIComponent(processCommand)}`;
      }
      return finalUrl;
    } else {
      // Convert back to proxy URL if needed
      try {
        const urlObj = new URL(url);
        const path = urlObj.pathname;
        return `/api/oss/proxy${path}`;
      } catch (e) {
        console.warn('Failed to parse OSS URL for proxy:', e);
        return url;
      }
    }
  }

  // THIRD: Handle DCDN URLs
  if (url.includes('dcdn.com') || url.includes('cdn.') || url.includes('cdnjs.') || url.includes('jsdelivr.') || url.includes('unpkg.')) {
    if (size) {
      const { width, height, quality = 75, format = 'webp' } = size;
      let processCommand = `image/format,${format}`;

      if (width && height) {
        processCommand += `/resize,m_fill,w_${width},h_${height}`;
      } else if (width) {
        processCommand += `/resize,w_${width}`;
      } else if (height) {
        processCommand += `/resize,h_${height}`;
      }

      processCommand += `/quality,q_${quality}`;

      const separator = url.includes('?') ? '&' : '?';
      return `${url}${separator}x-oss-process=${encodeURIComponent(processCommand)}`;
    }
    return url;
  }

  // FOURTH: Handle remaining proxy URLs (when useDirectAccess is false)
  if (isOssImage(url)) {

    // Check if it already has a style suffix
    const lastDashIndex = url.lastIndexOf('-');
    if (lastDashIndex !== -1) {
      const suffix = url.substring(lastDashIndex + 1);
      if (!suffix.includes('.')) {
        // It likely already has a style, return as is
        return url;
      }
    }

    // If size parameters are provided, use them
    if (size) {
      const { width, height, quality = 75, format = 'webp' } = size;
      let processCommand = `image/format,${format}`;

      if (width && height) {
        processCommand += `/resize,m_fill,w_${width},h_${height}`;
      } else if (width) {
        processCommand += `/resize,w_${width}`;
      } else if (height) {
        processCommand += `/resize,h_${height}`;
      }

      processCommand += `/quality,q_${quality}`;

      // Check if URL already has query parameters
      const separator = url.includes('?') ? '&' : '?';
      return `${url}${separator}x-oss-process=${encodeURIComponent(processCommand)}`;
    }

    // Default optimization: append -webp for supported formats
    if (/\.(jpg|jpeg|png)$/i.test(url)) {
      return `${url}-webp`;
    }

    return url;
  }

  return url;
}

// Get responsive image srcset
function getResponsiveImageUrls(url: string, sizes: number[]) {
  return sizes.map(size => ({
    url: getOptimizedOssUrl(url, { width: size }),
    size
  }));
}

// Export all functions
export {
  isOssImage,
  getOptimizedOssUrl,
  getResponsiveImageUrls,
  type ImageSize
};