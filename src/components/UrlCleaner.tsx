'use client';

import { useEffect, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

function UrlCleanerContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check if running in browser
    if (typeof window !== 'undefined') {
      // If the URL contains _rsc query param
      if (window.location.search.includes('_rsc=')) {
        // Create a new URL object
        const url = new URL(window.location.href);
        // Delete the _rsc parameter
        url.searchParams.delete('_rsc');
        // Replace the current history entry with the clean URL
        window.history.replaceState(null, '', url.toString());
      }
    }
  }, [pathname, searchParams]);

  return null;
}

export default function UrlCleaner() {
  return (
    <Suspense fallback={null}>
      <UrlCleanerContent />
    </Suspense>
  );
}
