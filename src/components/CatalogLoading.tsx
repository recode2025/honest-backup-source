import { LoaderCircle } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

export default async function CatalogLoading() {
  const t = await getTranslations('Home');
  return (
    <div className="site-width min-h-[65dvh] py-14">
      <div role="status" className="mb-9 flex items-center gap-3 font-medium text-muted-foreground">
        <LoaderCircle className="size-5 text-primary motion-safe:animate-spin" aria-hidden />
        {t('loading')}
      </div>
      <div className="grid gap-6 motion-safe:animate-pulse sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
        {[1, 2, 3].map(i => (
          <div key={i} className="space-y-5">
            <div className="aspect-[4/3] rounded-[1.375rem] bg-muted" />
            <div className="h-6 w-2/3 rounded-full bg-muted" />
            <div className="h-4 w-4/5 rounded-full bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
