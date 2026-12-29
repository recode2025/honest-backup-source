"use client"

import { useCallback, useRef, useState, useSyncExternalStore } from "react"
import { useLocale, useTranslations } from "next-intl"
import { ArrowUpRight, Check, ChevronDown, Globe, Menu } from "lucide-react"
import { useReducedMotion } from "motion/react"
import { Link, usePathname, useRouter } from "@/i18n/routing"
import { Brand } from "./Brand"
import SiteSearch from "./SiteSearch"
import DynamicIcon, { resolveNavIcon } from "./DynamicIcon"
import { Button } from "./ui/button"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./ui/dropdown-menu"

export type NavLink = { id: string; href: string; icon?: string | null; label: string }
const languages = { zh: "中文", en: "English", ja: "日本語" }

function onScroll(notify: () => void) {
  window.addEventListener("scroll", notify, { passive: true })
  return () => window.removeEventListener("scroll", notify)
}
const nearTop = () => window.scrollY < 16
const initialTop = () => true

export default function Navbar({ links, title, logo }: { links: NavLink[]; title: string; logo?: string }) {
  const t = useTranslations()
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const top = useSyncExternalStore(onScroll, nearTop, initialTop)
  const withCover = ["/", "/products", "/about", "/contact"].includes(pathname)
  const fullMenu = links.length <= 6 && links.reduce((n, link) => n + link.label.length, 0) <= 38
  const wide = links.length > 5 || locale === "ja"

  // Route changes can reset document scroll while the sticky header stays put.
  // Animate only the horizontal bounds, leaving the bottom edge anchored in CSS.
  const previousBar = useRef<DOMRect | null>(null)
  const indicatorRef = useCallback((bar: HTMLSpanElement | null) => {
    if (!bar) return
    const from = previousBar.current
    let slide: Animation | undefined
    if (from?.width && !reduced) {
      const { left, width } = bar.getBoundingClientRect()
      if (width && (from.left !== left || from.width !== width)) {
        slide = bar.animate([
          { transform: `translateX(${from.left - left}px) scaleX(${from.width / width})` },
          { transform: "none" },
        ], { duration: 240, easing: "ease-out" })
      }
    }
    return () => {
      previousBar.current = bar.getBoundingClientRect()
      slide?.cancel()
    }
  }, [reduced])

  function navigation(compact: boolean) {
    return links.map(link => {
      const path = link.href.split(/[?#]/)[0].replace(/\/$/, "") || "/"
      const current = link.href.startsWith("/") && (path === pathname || (path !== "/" && pathname.startsWith(path + "/")))
      return (
        <Link href={link.href} key={link.id} onClick={() => setOpen(false)}
          aria-current={current ? "page" : undefined}
          className={"relative inline-flex min-h-11 items-center gap-2 transition-colors hover:text-primary " +
            (compact ? "border-b py-3 text-lg" : "h-[4.5rem] text-[0.9375rem] whitespace-nowrap") +
            (current ? " font-semibold text-primary" : " font-medium")}>
          <DynamicIcon icon={resolveNavIcon(link.href, link.icon)} className={compact ? "mr-1 size-5" : "size-[1.125rem]"} />
          {link.label}
          {current && !compact && <span ref={indicatorRef} data-nav-indicator="" aria-hidden
            className="absolute inset-x-0 bottom-0 h-[3px] origin-left rounded-t-full bg-primary" />}
        </Link>
      )
    })
  }

  return (
    <header data-cover={withCover || undefined} data-overlay={withCover && top || undefined}
      className="nav-surface sticky top-0 z-40 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgba(120,128,144,.13)]">
      <div className="site-width flex min-h-16 items-center justify-between gap-2 lg:min-h-[4.5rem] lg:gap-6">
        <Link href="/" aria-label={title || "HONEST"} className="inline-flex min-h-11 min-w-0 items-center lg:max-w-[23%]">
          <Brand title={title} logo={logo} className="max-sm:gap-1.5 max-sm:[&>svg]:h-6 max-sm:[&>span]:text-xl" />
        </Link>
        {fullMenu && (
          <nav aria-label={t("Navbar.menu")} className={"hidden items-center gap-[clamp(1.1rem,2.3vw,2.5rem)] " + (wide ? "min-[72rem]:flex" : "lg:flex")}>
            {navigation(false)}
          </nav>
        )}
        <div className="flex shrink-0 items-center sm:gap-2 xl:gap-4">
          <SiteSearch />
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 text-sm font-medium hover:text-primary"
              aria-label={t("Navbar.language") + " · " + languages[locale as keyof typeof languages]}>
              <Globe className="size-[1.125rem]" aria-hidden />
              <span className="hidden xl:inline">{languages[locale as keyof typeof languages]}</span>
              <ChevronDown className="hidden size-3.5 xl:block" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              {Object.entries(languages).map(([lang, label]) => (
                <DropdownMenuItem key={lang} lang={lang} onSelect={() => {
                  if (locale !== lang) router.replace(pathname + window.location.search + window.location.hash, { locale: lang })
                }} className="min-h-11 justify-between">
                  {label}{lang === locale && <Check className="size-4" aria-hidden />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button asChild className="hidden h-10 rounded-full bg-foreground text-background hover:bg-foreground/85 sm:inline-flex has-[>svg]:px-5">
            <Link href="/contact#inquiry">{t("Home.quote")} <ArrowUpRight aria-hidden /></Link>
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label={t("Navbar.menu")}
              className={fullMenu ? (wide ? "min-[72rem]:hidden" : "lg:hidden") : ""}><Menu className="size-6" aria-hidden /></Button></DialogTrigger>
            <DialogContent aria-describedby={undefined} className="gap-2 rounded-3xl">
              <DialogTitle>{t("Navbar.menu")}</DialogTitle>
              <nav className="grid">{navigation(true)}</nav>
              <Button asChild className="mt-4 h-12 rounded-full">
                <Link onClick={() => setOpen(false)} href="/contact#inquiry">{t("Home.quote")} <ArrowUpRight aria-hidden /></Link>
              </Button>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  )
}
