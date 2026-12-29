import type { Metadata } from "next"
import { getSiteConfig } from "@/lib/config"
import { routing } from "@/i18n/routing"

export async function siteOrigin() {
  const config = await getSiteConfig()
  for (const value of [config.siteUrl, process.env.APP_ORIGIN, process.env.NEXT_PUBLIC_SITE_URL]) {
    if (value && URL.canParse(value) && /^https?:\/\//i.test(value)) return new URL(value).origin
  }
  return "https://www.honest.ln.cn"
}

export async function pageMetadata(locale: string, path: string, title: string, description: string): Promise<Metadata> {
  const [origin, config] = await Promise.all([siteOrigin(), getSiteConfig()])
  const page = (lang: string) => origin + "/" + lang + path
  const images = [config.logo || "/images/impeller.webp"]
  return {
    title, description,
    alternates: {
      canonical: page(locale),
      languages: Object.fromEntries(routing.locales.map(lang => [lang, page(lang)])),
    },
    openGraph: { type: "website", locale, title, description, url: page(locale), images },
    twitter: { card: "summary_large_image", title, description, images },
  }
}
