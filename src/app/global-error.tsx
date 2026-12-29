'use client';

import { useSyncExternalStore } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import zh from '../../messages/zh.json';
import en from '../../messages/en.json';
import ja from '../../messages/ja.json';
import './globals.css';

// This boundary can render without either the router or the locale provider.
const subscribe = () => () => {};
const readLocale = () => {
  const prefix = window.location.pathname.split('/')[1];
  return prefix === 'ja' || prefix === 'en' ? prefix : 'zh';
};

export default function GlobalError({ reset, error }: {
  reset: () => void;
  error: Error & { digest?: string };
}) {
  const locale = useSyncExternalStore(subscribe, readLocale, () => 'zh' as const);
  const t = { zh, en, ja }[locale].Home;
  return (
    <html lang={locale}>
      <body>
        <main className="site-width flex min-h-dvh flex-col items-center justify-center gap-6 py-12 text-center">
          <TriangleAlert className="size-9 text-muted-foreground" aria-hidden />
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.error}</h1>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={reset} className="min-h-11 rounded-full"><RefreshCw aria-hidden />{t.retry}</Button>
            <Button variant="outline" asChild className="min-h-11 rounded-full">
              <a href={'/' + locale}>{t.home}</a>
            </Button>
          </div>
          {process.env.NODE_ENV === 'development' && (
            <pre className="max-w-full overflow-auto rounded-xl bg-muted p-4 text-left text-sm">{error.stack || error.message}</pre>
          )}
        </main>
      </body>
    </html>
  );
}
