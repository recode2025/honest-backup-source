'use client';

import { useEffect, useState } from 'react';

interface ProtectedPhoneProps {
  phone: string;
  className?: string;
}

export default function ProtectedPhone({ phone, className }: ProtectedPhoneProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!mounted) {
    // Render a placeholder or nothing during SSR to prevent scraping
    return <span className={className}>Click to view</span>;
  }

  // Simple obfuscation: Render as a link but the href is set dynamically
  // We can also inject some invisible characters or spans if we want to be more aggressive
  // For now, client-side rendering is a good first step against static scrapers
  return (
    <a href={`tel:${phone}`} className={`hover:text-blue-600 transition-colors ${className || ''}`}>
      {phone}
    </a>
  );
}
