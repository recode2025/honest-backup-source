'use client';

import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowDown, ArrowRight, Search, SearchX, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import ProductTile, { type ProductSummary } from '@/components/ProductTile';
import { Link } from '@/i18n/routing';
import { cn } from '@/lib/utils';
import { quoteIds, quoteLimit } from './quote';

type Category = { id: number; name: string; parentId?: number | null };
type Product = ProductSummary & { categoryId?: number | null };

const labels = {
  zh: {
    all: '全部产品', categories: '产品分类', search: '搜索产品或型号', reset: '清除筛选', clear: '清除搜索', empty: '没有相符的产品', none: '暂无产品',
    add: '加入询价', selected: '已选', full: '已达上限', view: '查看清单', list: '询价清单', remove: '移除', clearList: '清空清单', quote: '继续询价',
  },
  en: {
    all: 'All products', categories: 'Categories', search: 'Search products or models', reset: 'Reset filters', clear: 'Clear search', empty: 'No matches found', none: 'No products available',
    add: 'Add to quote', selected: 'Selected', full: 'Limit reached', view: 'View list', list: 'Quote list', remove: 'Remove', clearList: 'Clear list', quote: 'Request quote',
  },
  ja: {
    all: 'すべての製品', categories: '製品カテゴリー', search: '製品名・型番を検索', reset: '絞り込みを解除', clear: '検索をクリア', empty: '該当する製品がありません', none: '製品はまだありません',
    add: '見積もりに追加', selected: '選択済み', full: '上限に達しました', view: 'リストを見る', list: '見積もりリスト', remove: '削除', clearList: 'すべて解除', quote: '見積もりを依頼',
  },
};

function updateParams(changes: Record<string, string | undefined>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, '', url);
}

export default function ProductsClient({ products, categories }: { products: Product[]; categories: Category[] }) {
  const locale = useLocale();
  const copy = labels[locale as keyof typeof labels] ?? labels.en;
  const params = useSearchParams();
  const [search, setSearch] = useState(() => params.get('q')?.slice(0, 120) ?? '');
  const [ids, setIds] = useState(() => quoteIds(params.get('items')).filter(id => products.some(item => item.id === id)));
  const chosen = ids.flatMap<Product>(id => products.find(item => item.id === id) ?? []);
  const full = chosen.length >= quoteLimit;
  const selected = categories.find(c => c.id === Number(params.get('categoryId')));
  const roots = categories.filter(c => !c.parentId || !categories.some(p => p.id === c.parentId));
  const parent = roots.find(c => c.id === selected?.parentId) ?? selected;
  const children = parent ? categories.filter(c => c.parentId === parent.id) : [];
  const query = search.trim().toLowerCase();
  const visible = products.filter(product => {
    if (selected && selected.id !== product.categoryId &&
      !(selected === parent && children.some(c => c.id === product.categoryId))) return false;
    return !query || [product.name, product.summary, product.category, String(product.id).padStart(4, '0')]
      .some(field => field?.toLowerCase().includes(query));
  });

  function choose(id?: number) {
    updateParams({ categoryId: id?.toString() });
  }

  function changeSearch(value: string) {
    setSearch(value);
    updateParams({ q: value });
  }

  function changeSelection(next: number[]) {
    if (next.length > quoteLimit) return;
    setIds(next);
    updateParams({ items: next.join(',') });
  }

  function showList() {
    const list = document.getElementById('quote-list');
    list?.focus({ preventScroll: true });
    list?.scrollIntoView({ block: 'nearest' });
  }

  const viewList = (
    <button type="button" onClick={showList} aria-controls="quote-list"
      className="inline-flex min-h-11 items-center gap-1 rounded-lg text-sm font-medium text-primary hover:underline">
      {copy.view} ({chosen.length}) <ArrowDown aria-hidden className="size-4" />
    </button>
  );

  const filterClass = (active: boolean) => cn(
    'inline-flex min-h-11 shrink-0 snap-start items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium sm:px-5 sm:text-[.9375rem] transition-colors active:opacity-80',
    active ? 'bg-foreground text-background' : 'bg-muted hover:bg-foreground/10'
  );

  return (
    <section className="site-width pt-8 pb-16 sm:pt-11 sm:pb-24" aria-label={copy.categories}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="relative order-first w-full shrink-0 lg:order-last lg:mt-1 lg:w-72">
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={copy.search}
            placeholder={copy.search}
            value={search}
            maxLength={120}
            onChange={event => changeSearch(event.target.value)}
            className="h-11 rounded-full border-transparent bg-muted pl-11 pr-12 shadow-none [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button type="button" aria-label={copy.clear} className="absolute right-0 top-0 grid size-11 place-items-center rounded-full text-muted-foreground hover:text-foreground" onClick={() => changeSearch('')}>
              <X aria-hidden className="size-4" />
            </button>
          )}
        </div>
        <div className="min-w-0">
          <div className="-mx-1 flex snap-x gap-2 overflow-x-auto p-1 sm:flex-wrap" role="group" aria-label={copy.categories}>
            <button type="button" className={filterClass(!selected)} aria-pressed={!selected} onClick={() => choose()}>
              {copy.all} <span className="tabular-nums">{products.length}</span>
            </button>
            {roots.map(c => (
              <button type="button" key={c.id} className={filterClass(parent?.id === c.id)}
                aria-pressed={parent?.id === c.id} onClick={() => choose(c.id)}>
                {c.name}
              </button>
            ))}
          </div>
          {parent && children.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-x-5 px-1" role="group" aria-label={parent.name}>
              {[{ ...parent, name: copy.all }, ...children].map(c => (
                <button type="button" key={c.id} onClick={() => choose(c.id)} aria-pressed={selected?.id === c.id}
                  className="min-h-11 min-w-11 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground aria-pressed:text-primary aria-pressed:underline aria-pressed:underline-offset-8">
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only">{copy.all} {visible.length}</div>
      <span role="status" className="sr-only">{copy.list} {chosen.length} / {quoteLimit}</span>
      {chosen.length > 0 && !visible.some(item => ids.includes(item.id)) && (
        <div className="mt-3">{viewList}</div>
      )}
      {visible.length > 0 ? (
        <MotionConfig reducedMotion="user">
          <ul className={cn('mt-7 grid grid-cols-1 gap-5 sm:mt-9 sm:grid-cols-2 sm:gap-y-8',
            visible.length === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3')}>
            {visible.map((item, i) => {
              const checked = ids.includes(item.id);
              const disabled = full && !checked;
              return (
                <motion.li key={item.id} layout="position" className="flex min-w-0 flex-col rounded-[1.375rem] bg-card ring-1 ring-border transition-shadow hover:shadow-[0_12px_36px_-15px_rgba(19,39,68,0.24)]" transition={{ duration: 0.24, ease: 'easeOut' }}>
                  <ProductTile product={item} preload={i < 3} />
                  <div className="mx-5 mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-3 pb-3 lg:mx-6">
                    <label className={cn('inline-flex min-h-11 items-center gap-2 text-sm font-medium',
                      disabled ? 'cursor-not-allowed text-muted-foreground' : 'cursor-pointer hover:text-primary',
                      checked && 'text-primary')}>
                      <input type="checkbox" aria-label={copy.add + ' · ' + item.name}
                        className="size-[1.125rem] cursor-[inherit] rounded-md accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        checked={checked} disabled={disabled}
                        onChange={() => changeSelection(checked ? ids.filter(id => id !== item.id) : [...ids, item.id])} />
                      {checked ? copy.selected : disabled ? copy.full : copy.add}
                    </label>
                    {checked && viewList}
                  </div>
                </motion.li>
              );
            })}
          </ul>
        </MotionConfig>
      ) : (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[1.375rem] bg-muted px-4 py-20 text-center">
          <SearchX aria-hidden className="size-8 text-muted-foreground" />
          <h2 className="text-xl font-semibold">{products.length ? copy.empty : copy.none}</h2>
          {(selected || search) && (
            <Button variant="outline" onClick={() => { setSearch(''); updateParams({ q: '', categoryId: '' }); }} className="min-h-11 rounded-full">
              {copy.reset}
            </Button>
          )}
        </div>
      )}
      {chosen.length > 0 && (
        <section id="quote-list" tabIndex={-1} aria-labelledby="quote-title" className="mt-10 rounded-[1.375rem] bg-muted p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="quote-title" className="text-xl font-semibold">
              {copy.list} <span className="ml-1 text-base font-medium tabular-nums text-muted-foreground">{chosen.length} / {quoteLimit}</span>
            </h2>
            <Button variant="ghost" className="min-h-11 text-muted-foreground" onClick={() => changeSelection([])}>{copy.clearList}</Button>
          </div>
          <ul className="my-5 flex flex-wrap gap-2">
            {chosen.map(item => (
              <li key={item.id} className="flex min-w-0 items-center rounded-2xl bg-card pl-4 text-sm font-medium">
                <span className="wrap-anywhere">{item.name}</span>
                <button type="button" aria-label={copy.remove + ' · ' + item.name}
                  className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  onClick={() => changeSelection(ids.filter(id => id !== item.id))}>
                  <X className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <Button asChild className="min-h-12 w-full rounded-full text-base has-[>svg]:px-6 sm:w-auto">
            <Link href={{ pathname: '/contact', query: { items: ids.join(',') }, hash: 'inquiry' }} prefetch={false}>
              {copy.quote} <ArrowRight aria-hidden />
            </Link>
          </Button>
        </section>
      )}
    </section>
  );
}
