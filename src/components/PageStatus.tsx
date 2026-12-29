import { ArrowLeft, FileQuestion, LockKeyhole, RefreshCw, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';

type Props = { status: 'missing' | 'forbidden' | 'error'; reset?: () => void };

export default function PageStatus({ status, reset }: Props) {
  const t = useTranslations('Home');
  const Icon = { missing: FileQuestion, forbidden: LockKeyhole, error: TriangleAlert }[status];

  return (
    <main className="site-width grid min-h-[90dvh] place-content-center justify-items-center gap-6 py-16 text-center">
      <div className="inline-flex items-center gap-3 text-2xl font-semibold tabular-nums text-muted-foreground">
        <Icon className="size-8" aria-hidden />
        {status === 'missing' ? '404' : status === 'forbidden' ? '403' : null}
      </div>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t(status)}</h1>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        {reset && <Button onClick={reset} className="min-h-11 rounded-full"><RefreshCw aria-hidden />{t('retry')}</Button>}
        <Button asChild variant={reset ? 'outline' : 'default'} className="min-h-11 rounded-full">
          <Link href="/"><ArrowLeft aria-hidden />{t('home')}</Link>
        </Button>
      </div>
    </main>
  );
}
