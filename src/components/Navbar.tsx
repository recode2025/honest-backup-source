'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { useLocale, useTranslations } from 'next-intl'
import { Link, usePathname, useRouter } from '@/i18n/routing'
import type { MenuLink, SiteInfo } from '@/lib/site'
import Brand from './Brand'
import { Chevron } from './site/Icons'
import { Check, ChevronDown, Globe2, Menu, Search } from 'lucide-react'
import { motion } from 'motion/react'
import { useMotionPreference } from './site/useMotionPreference'
import { NavIcon } from './site/NavIcon'

const NavOverlays = dynamic(() => import('./site/NavOverlays'), { ssr: false })

const languages = [
  { key: 'zh', name: '简体中文', short: '中文' },
  { key: 'en', name: 'English', short: 'EN' },
  { key: 'ja', name: '日本語', short: '日本語' },
]

// Keep the frosted appearance independent of the scroll position used for clicks.
// The two thresholds stop the background flickering near the edge of the hero.
function syncPosition(header: HTMLElement) {
  const y = window.scrollY
  const raised = header.dataset.raised === 'true'
  const next = y > (raised ? 12 : 32)
  if (next !== raised) header.dataset.raised = String(next)
  header.toggleAttribute('data-away', y > 0)
}

function showPageTop(header: HTMLElement) {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  syncPosition(header)
  if (!header.hasAttribute('data-instant')) return
  // Keep transitions off until the destination has painted in its final position.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    header.removeAttribute('data-instant')
  }))
}

export default function Navbar({ links, info }: { links: MenuLink[]; info: SiteInfo }) {
  const locale = useLocale()
  const t = useTranslations('Site')
  const path = usePathname()
  const router = useRouter()
  const [hover, setHover] = useState('')
  const [focus, setFocus] = useState('')
  const header = useRef<HTMLElement>(null)
  const pendingRoute = useRef('')
  const bar = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const reduce = useMotionPreference()
  const [instantOverlay, setInstantOverlay] = useState(false)
  const [overlays, setOverlays] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const contact = links.find(item => item.href === '/contact')
  const primary = links.filter(item => item.href !== '/contact')

  // Only a click on an internal navbar link should reset the new page. Back/forward
  // scroll restoration and query changes in the catalogue are left to the router.
  useLayoutEffect(() => {
    if (!pendingRoute.current) return
    if (header.current && window.location.pathname === pendingRoute.current) showPageTop(header.current)
    else header.current?.removeAttribute('data-instant')
    pendingRoute.current = ''
  }, [path])

  function beforeAction(event: React.MouseEvent<HTMLElement>) {
    const away = window.scrollY > 0
    setInstantOverlay(away)
    const anchor = (event.target as Element).closest('a')
    if (!anchor || anchor.target === '_blank' || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
      event.button !== 0 || anchor.origin !== location.origin || anchor.hash) return
    event.currentTarget.toggleAttribute('data-instant', away)
    pendingRoute.current = anchor.pathname === location.pathname ? '' : anchor.pathname
    if (!pendingRoute.current) showPageTop(event.currentTarget)
  }

  // The marker belongs to the nav row. Scroll offsets never enter the calculation.
  useLayoutEffect(() => {
    const nav = bar.current
    const pill = marker.current
    if (!nav || !pill) return
    const anchors = Array.from(nav.querySelectorAll('a'))
    const target = anchors.find(a => a.dataset.link === (hover || focus)) || anchors.find(a => a.hasAttribute('aria-current'))
    function place(instant: boolean) {
      if (!nav || !pill) return
      if (!target || !nav.offsetWidth) {
        pill.hidden = true
        return
      }
      const x = target.offsetLeft
      const width = target.offsetWidth
      pill.hidden = false
      pill.style.transitionDuration = instant || reduce || window.scrollY > 0 ? '0s' : ''
      pill.style.width = width + 'px'
      pill.style.transform = 'translateX(' + x + 'px)'
    }
    place(!nav.hasAttribute('data-ready'))
    nav.setAttribute('data-ready', '')
    const observer = new ResizeObserver(() => {
      if (target && pill.style.width === target.offsetWidth + 'px' && pill.style.transform === 'translateX(' + target.offsetLeft + 'px)') return
      place(true)
    })
    observer.observe(nav)
    anchors.forEach(anchor => observer.observe(anchor))
    return () => observer.disconnect()
  }, [hover, focus, path, links, reduce])

  useLayoutEffect(() => {
    const node = header.current
    if (!node) return
    const update = () => syncPosition(node)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setInstantOverlay(window.scrollY > 0)
        setDrawer(false)
        setOverlays(true)
        setSearch(v => !v)
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  function menuItem(link: MenuLink, mobile = false) {
    const active = path === link.href || (link.href !== '/' && path.startsWith(link.href + '/'))
    return <Link prefetch={false} scroll={link.href.includes('#')} key={link.href} href={link.href} data-link={link.href} aria-current={active ? 'page' : undefined}
      onPointerEnter={e => { if (!mobile && e.pointerType === 'mouse') setHover(link.href) }}
      onFocus={e => { if (!mobile && e.currentTarget.matches(':focus-visible')) setFocus(link.href) }}
      onBlur={() => setFocus('')} onClick={() => { if (mobile) setDrawer(false) }}>
      <span className="nav-icon-wrap"><NavIcon name={link.icon} href={link.href} /></span>
      <span className="nav-text">{link.label}</span>
      <Chevron className="mobile-chevron" />
    </Link>
  }

  function switchLocale(key: string) {
    setLanguageOpen(false)
    if (key !== locale) router.replace(path + window.location.search + window.location.hash, { locale: key, scroll: false })
    setDrawer(false)
  }

  return (
    <header ref={header} className="site-header" id="site-header" data-raised="false" onClickCapture={beforeAction}>
      <div className="wrap nav-row">
        <div aria-hidden className="floating-header" />
        <Link className="nav-brand" href="/" scroll={false} aria-label={info.brand}><Brand src={info.logo} name={info.brand} /></Link>
        <nav ref={bar} className="main-nav" aria-label={t('menu')} onPointerLeave={() => setHover('')}>
          <span className="nav-glass" aria-hidden ref={marker} hidden />
          {primary.slice(0, 5).map(link => menuItem(link))}
        </nav>
        <div className="nav-tools">
          <button type="button" className="tool-button press" aria-label={t('search')} onPointerEnter={() => void import('./site/NavOverlays')} onClick={() => { setOverlays(true); setSearch(true) }}><Search size={20} strokeWidth={1.8} /></button>
          <span className="nav-separator" />
          <div className="language-picker" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setLanguageOpen(false) }}
            onKeyDown={e => { if (e.key === 'Escape') { setLanguageOpen(false); e.currentTarget.querySelector('button')?.focus() } }}>
            <button type="button" className="language-toggle" aria-label={t('language')} aria-expanded={languageOpen} onClick={() => setLanguageOpen(v => !v)}>
              <Globe2 size={18} strokeWidth={1.65} /><span>{languages.find(lang => lang.key === locale)?.short}</span><ChevronDown size={13} strokeWidth={1.8} />
            </button>
            {languageOpen && <motion.div className="language-popup" role="group" aria-label={t('language')}
              initial={reduce || instantOverlay ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .18 }}>
              {languages.map(lang => <button key={lang.key} type="button" lang={lang.key} aria-pressed={locale === lang.key}
                onMouseDown={event => event.preventDefault()} onClick={() => switchLocale(lang.key)}>
                {lang.name}{locale === lang.key && <Check size={16} />}</button>)}
            </motion.div>}
          </div>
          {contact && <Link className="nav-contact" href={contact.href} scroll={false}><NavIcon name={contact.icon} href={contact.href} />{contact.label}</Link>}
          <button className={'mobile-nav-toggle tool-button press' + (primary.length > 5 ? ' extra-links' : '')} aria-label={t('menu')} aria-expanded={drawer} onClick={() => { setOverlays(true); setDrawer(true) }}><Menu size={22} strokeWidth={1.7} /></button>
        </div>
      </div>
      {overlays && <NavOverlays immediate={instantOverlay || reduce} drawer={drawer} search={search} close={() => { setDrawer(false); setSearch(false) }}
        logo={<Brand src={info.logo} name={info.brand} />}>
        <nav className="mobile-nav">{links.map(link => menuItem(link, true))}</nav>
        <div className="mobile-languages">{languages.map(lang =>
          <button type="button" key={lang.key} aria-pressed={locale === lang.key} onClick={() => switchLocale(lang.key)}>{lang.name}</button>
        )}</div>
      </NavOverlays>}
    </header>
  )
}
