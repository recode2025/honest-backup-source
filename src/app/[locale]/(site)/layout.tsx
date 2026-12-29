import "./site.css"
import { getLocale, getTranslations } from "next-intl/server"
import Navbar, { type NavLink } from "@/components/Navbar"
import Footer from "@/components/Footer"
import { getNavbarLinks } from "@/lib/navbar"
import { defaultPages, destinationKey, menuHref } from "@/lib/navigation"
import { getSiteConfig } from "@/lib/config"
import { getLocalizedContent } from "@/utils/locale"

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [locale, t, rawLinks, config] = await Promise.all([
    getLocale(), getTranslations(), getNavbarLinks(), getSiteConfig(),
  ])
  const links: NavLink[] = rawLinks.map(({ id, href, icon, label }) => ({
    id, href: menuHref(href), icon, label: getLocalizedContent(label, locale),
  })).filter(link => link.label && destinationKey(link.href))

  if (!links.length) {
    for (const id of defaultPages) {
      links.push({ id, href: id === "home" ? "/" : "/" + id, label: t("Navbar." + id) })
    }
  }
  const title = getLocalizedContent(config.title, locale)
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[80] focus:bg-card focus:p-4">{t("Home.skip")}</a>
      <Navbar links={links} title={title} logo={config.logo} />
      <main id="main" className="grow">{children}</main>
      <Footer config={config} links={links} title={title} />
    </>
  )
}
