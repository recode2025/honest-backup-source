'use client'

import { useEffect, useRef, useState } from 'react'
import { ConfigProvider, Drawer, Input, Modal, Spin, Empty } from 'antd'
import { Search, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'
import { Arrow, Chevron } from './Icons'
import Photo from './Photo'

type Hit = { id: number; name: string; image: string; categoryName: string }

function ProductSearch({ close }: { close: () => void }) {
  const t = useTranslations('Site')
  const locale = useLocale()
  const results = useRef<HTMLAnchorElement>(null)
  const [query, setQuery] = useState('')
  const [list, setList] = useState<Hit[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/search?locale=' + locale, { signal: controller.signal })
      .then(r => { if (!r.ok) throw Error(); return r.json() })
      .then(json => setList(json.data))
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [locale])

  const keyword = query.toLocaleLowerCase().trim()
  const hits = list?.filter(item => (item.name + ' ' + item.categoryName).toLocaleLowerCase().includes(keyword)).slice(0, 5)
  const resultsUrl = '/products' + (keyword ? '?q=' + encodeURIComponent(query.trim()) : '')
  return (
    <div className="search-body">
      <Input autoFocus variant="borderless" size="large" prefix={<Search size={20} />} placeholder={t('searchPlaceholder')}
        aria-label={t('search')} value={query} onChange={e => setQuery(e.target.value)} allowClear maxLength={100}
        onPressEnter={event => {
          // Closing immediately restores focus to the navbar button. Consume Enter
          // here so its default action cannot click that button a second time.
          event.preventDefault()
          results.current?.click()
        }} />
      <div className="search-title">{keyword ? t('search') : t('popular')}</div>
      {error ? <p>{t('error')}</p> : !hits ? <Spin /> : hits.length === 0 ? <Empty description={t('noResults')} image={Empty.PRESENTED_IMAGE_SIMPLE} /> :
        hits.map(item => (
          <Link className="search-hit" scroll={false} href={'/products/' + item.id} key={item.id} onClick={close}>
            <span><Photo src={item.image} alt="" sizes="64px" /></span>
            <div><b>{item.name}</b><small>{item.categoryName}</small></div>
            <Chevron />
          </Link>
        ))}
      <Link ref={results} className="search-every" href={resultsUrl} prefetch={false} scroll={false} onClick={close}>
        {keyword ? t('searchResults') : t('viewProducts')} <Arrow />
      </Link>
    </div>
  )
}

export default function NavOverlays({ immediate, drawer, search, close, logo, children }: {
  immediate: boolean; drawer: boolean; search: boolean; close: () => void; logo: React.ReactNode; children: React.ReactNode
}) {
  const t = useTranslations('Site')
  return <ConfigProvider theme={{ token: { motion: !immediate } }}>
    <Drawer open={drawer} onClose={close} placement="right" size="min(390px, 90vw)" closeIcon={false}
      title={logo} extra={<button aria-label={t('close')} className="tool-button" onClick={close}><X size={19} /></button>}
      rootClassName="menu-drawer" destroyOnHidden>{children}</Drawer>
    <Modal open={search} title={t('search')} footer={null} onCancel={close} width={560}
      rootClassName="search-modal" destroyOnHidden>
      <ProductSearch close={close} />
    </Modal>
  </ConfigProvider>
}
