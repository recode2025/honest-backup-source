"use client"

import Image from "next/image"
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Link } from "@/i18n/routing"
import { getLocalizedContent } from "@/utils/locale"
import { Brand } from "./Brand"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./ui/dialog"
import type { NavLink } from "./Navbar"

export default function Footer({ config, links, title }: { config: Record<string, string>; links: NavLink[]; title: string }) {
  const t = useTranslations("Footer")
  const contact = useTranslations("Contact")
  const home = useTranslations("Home")
  const locale = useLocale()
  const localize = (key: string) => getLocalizedContent(config[key], locale)
  const email = config.email || config.contactEmail
  const phone = config.phone
  const address = localize("contactAddress") || localize("address")
  return (
    <footer className="border-t bg-muted pb-[env(safe-area-inset-bottom)] text-sm text-muted-foreground">
      <div className="site-width">
        <div className="grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.85fr_1.25fr] lg:py-16">
          <div className="sm:col-span-2 lg:col-auto">
            <Link href="/" aria-label={title || "HONEST"} className="inline-flex min-h-11 max-w-full items-center">
              <Brand title={title} logo={config.logo} className="max-w-full text-foreground" />
            </Link>
            <p className="mt-3 max-w-xs text-[.9375rem] leading-7">{localize("footerDesc") || localize("description") || t("aboutDesc")}</p>
          </div>
          <div>
            <h2 className="mb-3 font-semibold text-foreground">{t("quickLinks")}</h2>
            <div className="flex flex-wrap gap-x-6 lg:flex-col lg:items-start">
              {links.map(link => <Link key={link.id} href={link.href} className="inline-flex min-h-11 items-center hover:text-primary lg:min-h-8">{link.label}</Link>)}
            </div>
          </div>
          <div className="flex flex-col items-start wrap-anywhere">
            <h2 className="mb-3 font-semibold text-foreground">{t("contactInfo")}</h2>
            {email && <a className="flex min-h-11 items-center gap-3 hover:text-primary" href={"mailto:" + email}><Mail className="size-4 shrink-0" aria-hidden />{email}</a>}
            {phone && <a className="flex min-h-11 items-center gap-3 hover:text-primary" href={"tel:" + phone.replace(/[^+0-9]/g, "")}><Phone className="size-4" aria-hidden />{phone}</a>}
            {(config.wechat || config.wechatQr) && (
              <Dialog>
                <DialogTrigger className="flex min-h-11 items-center gap-3 hover:text-primary"><MessageCircle className="size-4" aria-hidden />{contact("wechat")}</DialogTrigger>
                <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
                  <DialogTitle>{contact("wechat")}</DialogTitle>
                  {config.wechatQr && <Image className="mx-auto" width={220} height={220} src={config.wechatQr} alt={contact("wechatQr")} />}
                  {config.wechat && <p className="text-center select-all">{config.wechat}</p>}
                </DialogContent>
              </Dialog>
            )}
            {address && <p className="mt-2 flex gap-3 leading-6"><MapPin className="mt-1 size-4 shrink-0" aria-hidden />{address}</p>}
            {!email && !phone && !config.wechat && !config.wechatQr &&
              <p className="max-w-xs leading-6">{contact("infoDesc")}</p>}
            <Link href="/contact#inquiry" className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline">
              {home("drawingQuote")} <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t py-6 text-[0.8125rem]">
          <span>{localize("copyright") || "© " + new Date().getFullYear() + " " + (title || "HONEST") + " · " + t("rights")}</span>
          {config.icp && <span>{config.icp}</span>}
        </div>
      </div>
    </footer>
  )
}
