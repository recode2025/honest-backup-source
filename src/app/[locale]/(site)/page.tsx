import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"
import { ArrowRight, CircleCheck, Cog, DraftingCompass, Layers3, PackageCheck, ScanLine } from "lucide-react"
import ManufacturingSteps from "@/components/ManufacturingSteps"
import SectionMark from "@/components/SectionMark"
import HomeClient from "@/components/HomeClient"
import FeaturedProducts from "@/components/FeaturedProducts"
import CatalogImage from "@/components/CatalogImage"
import { Button } from "@/components/ui/button"
import { Link } from "@/i18n/routing"
import { getSiteConfig } from "@/lib/config"
import { pageMetadata } from "@/lib/site-metadata"
import { getLocalizedContent } from "@/utils/locale"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "Home" })
  const config = await getSiteConfig()
  const description = getLocalizedContent(config.siteDescription || config.description, locale) || t("metaDescription")
  return pageMetadata(locale, "", t("metaTitle"), description)
}

export default async function Home() {
  const [locale, t, config, processText] = await Promise.all([
    getLocale(), getTranslations("Home"), getSiteConfig(), getTranslations("Process"),
  ])
  const content = (key: string, fallback?: string) =>
    getLocalizedContent(config[key], locale) || (fallback ? t(fallback) : "")
  const capabilities = [1, 2, 3, 4]
  const processIcons = [DraftingCompass, Layers3, Cog, ScanLine, PackageCheck]
  const features = ["cnc", "quality", "supplyChain"].map((key, i) => ({
    title: content("home_feature_" + (i + 1) + "_title", key + "Title"),
    description: content("home_feature_" + (i + 1) + "_desc", key + "Desc"),
  }))
  const images = capabilities.map(i => config["home_capability_image_" + i]).filter(Boolean)

  return (
    <>
      <HomeClient title={content("heroTitle")} description={content("heroDesc", "heroDesc")} image={config.heroImage} />
      <FeaturedProducts />
      <section className="bg-muted py-14 sm:py-16 lg:py-20">
        <div className="site-width">
          <SectionMark>Manufacturing</SectionMark>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
            <h2 className="section-title">{content("home_core_title", "coreCompetitiveness")}</h2>
            <p className="max-w-xl leading-relaxed text-muted-foreground sm:text-[1.0625rem]">{content("home_core_desc", "coreDesc")}</p>
          </div>
          <ManufacturingSteps features={features} more={t("learn")} />
        </div>
      </section>
      <section className="site-width grid items-center gap-10 py-16 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:py-24">
        <div className={"grid aspect-[1.45] gap-3 overflow-hidden rounded-[1.625rem] lg:aspect-[1.24] " + (images.length > 1 ? "grid-cols-2" : "")}>
          {(images.length ? images : ["/images/workshop.webp"]).map((image, i) => (
            <div className={"relative " + (images.length === 3 && !i ? "row-span-2" : "")} key={i}>
              <CatalogImage src={image} width={1100} alt={i === 0 ? content("capTitle", "capabilitiesTitle") : ""}
                sizes="(min-width:1024px) 50vw, 100vw" />
            </div>
          ))}
        </div>
        <div>
          <SectionMark>Workshop</SectionMark>
          <h2 className="section-title mt-4">{content("capTitle", "capabilitiesTitle")}</h2>
          <p className="mt-5 leading-7 text-muted-foreground">{content("capDesc", "capabilitiesDesc")}</p>
          <ul className="my-7 divide-y border-y">
            {capabilities.map(i => <li key={i} className="flex items-center gap-3 py-3.5 font-medium">
              <CircleCheck className="size-5 shrink-0 text-primary" aria-hidden />{content("capItem" + i, "cap" + i)}
            </li>)}
          </ul>
          <Link href="/products" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline">
            {t("capAction")}<ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </section>
      <section className="site-width border-t py-14 lg:py-20">
        <h2 className="section-title">{processText("title")}</h2>
        <ol className="mt-9 grid md:mt-12 md:grid-cols-5">
          {processIcons.map((Icon, i) => <li key={i} className="relative flex gap-5 pb-7 last:pb-0 md:block md:pb-0">
            {i < 4 && <span aria-hidden className="absolute top-12 bottom-0 left-6 border-l md:inset-x-0 md:top-6 md:bottom-auto md:left-0 md:border-t md:border-l-0" />}
            <div className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-muted text-primary ring-8 ring-background">
              <Icon className="size-[1.45rem]" aria-hidden />
            </div>
            <div className="md:mt-6 md:pr-4">
              <h3 className="text-lg font-semibold tracking-tight lg:text-xl">{processText("step" + (i + 1))}</h3>
              <p className="mt-2 text-[.9375rem] leading-6 text-muted-foreground">{processText("detail" + (i + 1))}</p>
            </div>
          </li>)}
        </ol>
      </section>
      <section className="relative isolate overflow-hidden bg-[#0a1525] text-white">
        <div className="absolute inset-0 -z-10">
          <CatalogImage src="/images/honest-drawing.webp" width={1640} sizes="100vw" alt=""
            className="object-cover object-[64%_center]" />
          <div className="absolute inset-0 bg-linear-to-r from-[#030b16]/95 via-[#030b16]/70 to-[#030b16]/25 sm:via-[#030b16]/40 sm:to-transparent" />
        </div>
        <div className="site-width py-14 sm:py-16 lg:py-20">
          <h2 className="section-title sm:max-w-[54%]">{content("ctaTitle", "readyToStart")}</h2>
          <p className="mt-4 leading-7 text-[#dce5f2] sm:max-w-[48%]">{content("ctaDesc", "uploadDesc")}</p>
          <Button asChild className="mt-7 min-h-12 rounded-full bg-white text-base text-[#14223a] hover:bg-slate-100 has-[>svg]:px-7">
            <Link href="/contact#inquiry">{t("getQuote")} <ArrowRight aria-hidden /></Link>
          </Button>
        </div>
      </section>
    </>
  )
}
