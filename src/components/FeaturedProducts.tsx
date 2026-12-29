import { ArrowRight } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"
import { Link } from "@/i18n/routing"
import { getProducts } from "@/lib/catalog"
import { getLocalizedContent } from "@/utils/locale"
import ProductTile from "./ProductTile"

export default async function FeaturedProducts() {
  const [products, locale, t] = await Promise.all([getProducts(8), getLocale(), getTranslations("Products")])
  if (!products.length) return null

  return (
    <section className="site-width pt-9 pb-14 sm:pt-12 lg:pb-20" aria-labelledby="featured-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-8">
        <h2 className="section-title" id="featured-heading">{t("featuredTitle")}</h2>
        <Link href="/products" className="group inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary hover:underline sm:text-base">
          {t("viewAll")} <ArrowRight className="size-[1.125rem] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-10 lg:grid-cols-4 xl:gap-x-6">
        {products.map(product => (
          <ProductTile compact key={product.id} product={{
            id: product.id, name: getLocalizedContent(product.name, locale),
            image: product.image || product.images?.[0], category: getLocalizedContent(product.categoryRel?.name, locale),
          }} />
        ))}
      </div>
    </section>
  )
}
