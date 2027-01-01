'use client'

import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Button, Empty, Input, Pagination } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import { ProductCard } from '@/components/site/ProductCard'
import type { CategoryView, ProductView } from '@/lib/site'

const perPage = 12

export default function ProductsClient({ products, categories }: { products: ProductView[]; categories: CategoryView[] }) {
  const t = useTranslations('Site')
  const search = useSearchParams()
  const query = search.get('q') || ''
  const category = categories.find(c => c.slug === search.get('category'))
  const parent = category?.parentId ? categories.find(c => c.id === category.parentId) : category
  const roots = categories.filter(c => !c.parentId)
  const children = categories.filter(c => c.parentId === parent?.id)
  const ids = new Set(category?.parentId ? [category.id] : [parent?.id, ...children.map(c => c.id)])
  const terms = query.trim().toLowerCase().split(/\s+/)
  const filtered = products.filter(p => {
    if (category && (!p.categoryId || !ids.has(p.categoryId))) return false
    const fields = [p.name, p.summary, p.categoryName].join(' ').toLowerCase()
    return terms.every(term => fields.includes(term))
  })
  const page = Math.min(Math.max(1, parseInt(search.get('page') || '1', 10) || 1), Math.max(1,Math.ceil(filtered.length / perPage)))
  const visible = filtered.slice((page - 1) * perPage, page * perPage)

  function update(key: 'q' | 'category' | 'page' | 'reset', value = '') {
    const params = new URLSearchParams(key === 'reset' ? '' : window.location.search)
    params.delete('page')
    if (value) params.set(key, value)
    else params.delete(key)
    const url = location.pathname + (params.size ? '?' + params.toString() : '')
    if (key === 'q') window.history.replaceState(null, '', url)
    else window.history.pushState(null, '', url)
    if (key === 'page') document.getElementById('catalogue')?.scrollIntoView({ block: 'start' })
  }

  return <section className="wrap catalogue" id="catalogue" aria-label={t('products')}>
    <div className="catalogue-bar">
      <div role="group" aria-label={t('category')} className="filters">
        <button aria-pressed={!category} onClick={() => update('category')}>{t('allProducts')}</button>
        {roots.map(group => <button key={group.id} aria-pressed={group.id === parent?.id}
          onClick={() => update('category', group.slug)}>{group.name}</button>)}
      </div>
      <Input prefix={<SearchOutlined />} placeholder={t('search')} aria-label={t('search')}
        value={query} maxLength={100} allowClear onChange={e => update('q',e.target.value)} />
    </div>
    {children.length > 0 && parent && <div className="filters subfilters" role="group" aria-label={parent.name}>
      <button aria-pressed={parent.id === category?.id} onClick={() => update('category',parent.slug)}>{t('all')}</button>
      {children.map(group => <button key={group.id} aria-pressed={group.id === category?.id}
        onClick={() => update('category', group.slug)}>{group.name}</button>)}
    </div>}
    <div className="results-note">
      <span aria-live="polite">{t('results',{ n: filtered.length })}</span>
      {(query || category) && <Button type="link" size="small" onClick={() => update('reset')}>{t('clear')}</Button>}
    </div>
    {visible.length ? <div className="product-grid">
      {visible.map(p => <ProductCard key={p.id} product={p} />)}
    </div> : <div className="no-results"><Empty description={products.length ? t('noResults') : t('noProducts')}>
      {(query || category) && <Button type="primary" shape="round" onClick={() => update('reset')}>{t('clear')}</Button>}
    </Empty></div>}
    <Pagination align="center" current={page} pageSize={perPage} total={filtered.length} showSizeChanger={false}
      hideOnSinglePage responsive onChange={next => update('page', next === 1 ? '' : String(next))} />
  </section>
}
