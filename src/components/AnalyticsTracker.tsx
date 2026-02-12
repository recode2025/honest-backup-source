
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useLocale } from 'next-intl';

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const locale = useLocale();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    // Skip admin routes from public tracking if desired, or track them too. 
    // Usually we track everything or exclude /admin. 
    // Let's exclude /admin to keep stats relevant to public users.
    if (pathname.startsWith('/manager')) return;

    // Avoid double tracking
    if (lastTracked.current === pathname) return;

    const timer = setTimeout(() => {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: pathname, locale }),
      }).catch((err) => console.error('Analytics error:', err));
      
      lastTracked.current = pathname;
    }, 1000);

    return () => clearTimeout(timer);
  }, [pathname, locale]);

  return null;
}
