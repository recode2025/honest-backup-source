'use client';

import { useState, type KeyboardEvent } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import CatalogImage from '@/components/CatalogImage';
import { cn } from '@/lib/utils';

const labels = {
  zh: { open: '查看大图', close: '关闭', previous: '上一张图片', next: '下一张图片', zoomIn: '放大', zoomOut: '缩小' },
  en: { open: 'View full image', close: 'Close', previous: 'Previous image', next: 'Next image', zoomIn: 'Zoom in', zoomOut: 'Zoom out' },
  ja: { open: '拡大表示', close: '閉じる', previous: '前の画像', next: '次の画像', zoomIn: '拡大', zoomOut: '縮小' },
};

export default function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const locale = useLocale();
  const copy = labels[locale as keyof typeof labels] ?? labels.en;
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const hasMany = images.length > 1;
  const count = `${index + 1} / ${images.length}`;
  const control = 'grid size-11 shrink-0 place-items-center rounded-full bg-background text-foreground transition-colors hover:bg-foreground hover:text-background active:opacity-80';

  function step(delta: number) {
    setZoomed(false);
    setIndex(current => (current + images.length + delta) % images.length);
  }

  function navigate(event: KeyboardEvent) {
    if (hasMany && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  }

  if (!images.length) {
    return <div className="relative aspect-[4/3] overflow-hidden rounded-[1.375rem]"><CatalogImage alt={title} width={880} sizes="50vw" /></div>;
  }

  const arrows = hasMany && (
    <>
      <button type="button" aria-label={copy.previous} className={cn(control, 'absolute left-3 top-1/2 -translate-y-1/2 shadow-sm')} onClick={() => step(-1)}>
        <ChevronLeft aria-hidden className="size-5" />
      </button>
      <button type="button" aria-label={copy.next} className={cn(control, 'absolute right-3 top-1/2 -translate-y-1/2 shadow-sm')} onClick={() => step(1)}>
        <ChevronRight aria-hidden className="size-5" />
      </button>
    </>
  );

  return (
    <div className="min-w-0 self-start lg:sticky lg:top-28" onKeyDown={navigate}>
      <Dialog onOpenChange={() => setZoomed(false)}>
        <div className="relative aspect-[1.28] rounded-[1.625rem] bg-muted">
          <DialogTrigger asChild>
            <button type="button" aria-label={copy.open + ' · ' + title} className="group absolute inset-0 cursor-zoom-in overflow-hidden rounded-[inherit]">
              <CatalogImage src={images[index]} alt={title} width={1200} sizes="(min-width: 1024px) 50vw, 100vw" preload className={cn("object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.04]", images[index].startsWith("/images/") && "bg-[#eef0f4] dark:brightness-90")} />
              <span className={cn(control, 'absolute bottom-3 right-3 shadow-sm')}><Maximize2 className="size-4" aria-hidden /></span>
            </button>
          </DialogTrigger>
          {arrows}
        </div>
        <DialogContent aria-describedby={undefined} showCloseButton={false}
          className="max-h-[92dvh] max-w-[96vw] gap-2 overflow-y-auto rounded-[1.375rem] border-0 bg-muted p-3 shadow-none sm:max-w-[min(92vw,90rem)]">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <DialogTitle className="min-w-0 truncate pl-2 text-base">{title}</DialogTitle>
            {hasMany && <span aria-live="polite" className="ml-auto shrink-0 text-sm tabular-nums">{count}</span>}
            <button type="button" className={control} aria-label={zoomed ? copy.zoomOut : copy.zoomIn} onClick={() => setZoomed(!zoomed)}>
              {zoomed ? <ZoomOut className="size-5" aria-hidden /> : <ZoomIn className="size-5" aria-hidden />}
            </button>
            <DialogClose aria-label={copy.close} className={control}><X className="size-5" aria-hidden /></DialogClose>
          </div>
          <div className="relative min-w-0">
            <div key={index} className="h-[min(72dvh,64rem)] overflow-auto rounded-xl">
              <div className={cn('relative', zoomed ? 'size-[185%]' : 'size-full')}>
                <CatalogImage src={images[index]} alt={title} width={2000} sizes="96vw" className="object-contain" />
              </div>
            </div>
            {arrows}
          </div>
        </DialogContent>
      </Dialog>

      {hasMany && (
        <div className="mt-3 flex items-center gap-3">
          <ul className="flex min-w-0 gap-3 overflow-x-auto p-1">
            {images.map((src, i) => (
              <li key={src} className="flex shrink-0">
                <button type="button" aria-label={title + ' ' + (i + 1)} aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                  className="relative size-16 overflow-hidden rounded-xl bg-muted transition-shadow aria-pressed:ring-2 aria-pressed:ring-primary aria-pressed:ring-offset-2 aria-pressed:ring-offset-background sm:size-20">
                  <CatalogImage src={src} width={180} alt="" sizes="80px" />
                </button>
              </li>
            ))}
          </ul>
          <span aria-live="polite" className="ml-auto shrink-0 text-sm tabular-nums text-muted-foreground">{count}</span>
        </div>
      )}
    </div>
  );
}
