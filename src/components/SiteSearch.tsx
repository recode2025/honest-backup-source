"use client"

import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { useLocale, useTranslations } from "next-intl"
import { ArrowUpRight, Box, LoaderCircle, Newspaper, Search } from "lucide-react"
import { Link } from "@/i18n/routing"
import type { searchIndex } from "@/lib/catalog"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import { Button } from "./ui/button"
import { Input } from "./ui/input"

type Index = Awaited<ReturnType<typeof searchIndex>>
const normalize = (text: string) => text.normalize("NFKC").toLowerCase()

function Results({ close }: { close: () => void }) {
  const locale = useLocale()
  const t = useTranslations("Navbar")
  const [query, setQuery] = useState("")
  const [data, setData] = useState<Index | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch("/api/search?locale=" + locale, { signal: controller.signal })
        if (!response.ok) throw new Error()
        setData(await response.json())
      } catch {
        if (!controller.signal.aborted) setFailed(true)
      }
    }
    void load()
    return () => controller.abort()
  }, [locale, attempt])

  const term = normalize(query.trim())
  const groups = (["products", "news"] as const).map(section => {
    const items = (data?.[section] ?? []).filter(item => {
      const category = "category" in item ? item.category : ""
      const code = section === "products" ? String(item.id).padStart(4, "0") : ""
      return normalize([item.title, category, item.summary, code].join(" ")).includes(term)
    })
    return { section, items }
  })

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing) return
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("a"))
    if (!links.length || !input.current) return
    if (event.key === "Enter" && event.target === input.current && term) {
      event.preventDefault()
      links[0].click()
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const controls = [input.current, ...links]
      const i = controls.findIndex(node => node === event.target)
      if (i < 0) return
      event.preventDefault()
      controls[(i + (event.key === "ArrowDown" ? 1 : -1) + controls.length) % controls.length].focus()
    }
  }

  return (
    <DialogContent aria-describedby={undefined} onKeyDown={navigate}
      className="grid-cols-1 gap-3 rounded-3xl p-4 sm:max-w-xl sm:p-5">
      <DialogTitle className="flex h-8 items-center px-1">{t("search")}</DialogTitle>
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input ref={input} type="search" aria-label={t("searchHint")} placeholder={t("searchHint")}
          className="h-12 rounded-xl border-0 bg-muted pl-11 md:text-base" value={query}
          onChange={event => setQuery(event.target.value)} />
      </div>
      <div aria-live="polite" className="max-h-[50dvh] min-h-32 overflow-y-auto overscroll-contain p-1">
        {failed ? (
          <div className="grid justify-items-center gap-4 py-4 text-sm">
            {t("searchError")}
            <Button variant="outline" onClick={() => { setFailed(false); setAttempt(attempt + 1) }}>{t("retry")}</Button>
          </div>
        ) : !data ? (
          <p role="status" className="flex items-center justify-center gap-2 py-10 text-sm">
            <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />{t("loading")}
          </p>
        ) : groups.every(group => !group.items.length) ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{t("noResults")}</p>
        ) : groups.map(({ section, items }) => {
          if (!items.length) return null
          const Icon = section === "news" ? Newspaper : Box
          return (
            <section key={section} className="mb-3 last:mb-0">
              <h3 className="mb-1 px-2 text-sm font-medium text-muted-foreground">{t(section)}</h3>
              {items.slice(0, term ? items.length : 3).map(item => (
                <Link key={item.id} href={"/" + section + "/" + item.id} prefetch={false} onClick={close}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted focus-visible:bg-muted">
                  <Icon className="size-[1.125rem] shrink-0 text-primary" aria-hidden />
                  <span className="line-clamp-2 min-w-0 flex-1 text-[0.9375rem] wrap-anywhere">{item.title}</span>
                  <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              ))}
            </section>
          )
        })}
      </div>
    </DialogContent>
  )
}

export default function SiteSearch() {
  const t = useTranslations("Navbar")
  const [open, setOpen] = useState(false)
  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k" && !event.isComposing
        && !document.querySelector(':is([role="dialog"], [role="menu"]):not([data-state="closed"])')) {
        event.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener("keydown", shortcut)
    return () => document.removeEventListener("keydown", shortcut)
  }, [])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={t("search")} aria-keyshortcuts="Meta+K Control+K"
          title={t("search") + " (⌘/Ctrl K)"} className="size-11 rounded-full">
          <Search className="size-[1.1875rem]" />
        </Button>
      </DialogTrigger>
      {open && <Results close={() => setOpen(false)} />}
    </Dialog>
  )
}
