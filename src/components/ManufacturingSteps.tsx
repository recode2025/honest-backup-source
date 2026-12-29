"use client"

import { useState } from "react"
import { ArrowRight, Box, ChevronDown, ScanLine, Spline } from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { Link } from "@/i18n/routing"
import CatalogImage from "@/components/CatalogImage"

const photos = ["turning", "inspection", "portfolio"]
const icons = [Spline, ScanLine, Box]

export default function ManufacturingSteps({ features, more }: {
  features: { title: string; description: string }[]; more: string
}) {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  return (
    <div className="mt-9 grid items-center gap-7 lg:mt-12 lg:grid-cols-[.84fr_1.25fr] lg:gap-14 xl:gap-20">
      <div className="min-w-0 max-lg:order-last">
        <div className="divide-y border-y">
          {features.map(({ title, description }, i) => {
            const Icon = icons[i]
            const selected = i === active
            return (
              <div key={i} className="py-2 md:py-3">
                <h3>
                  <button type="button" id={"feature-" + i} aria-expanded={selected} aria-disabled={selected}
                    aria-controls={"feature-content-" + i} onClick={() => setActive(i)}
                    className="group flex min-h-14 w-full items-center gap-4 rounded-lg text-left text-xl font-semibold tracking-tight hover:text-primary sm:text-[1.375rem]">
                    <Icon aria-hidden className={"size-6 shrink-0 " + (selected ? "text-primary" : "text-muted-foreground")} />
                    <span className="grow">{title}</span>
                    <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-aria-expanded:rotate-180" aria-hidden />
                  </button>
                </h3>
                <motion.div id={"feature-content-" + i} aria-hidden={!selected} initial={false}
                  className="overflow-hidden" animate={{ height: selected ? "auto" : 0, opacity: selected ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : .22, ease: "easeOut" }}>
                  <p className="pt-1 pb-4 pl-10 text-[.975rem] leading-7 text-muted-foreground sm:text-base">{description}</p>
                </motion.div>
              </div>
            )
          })}
        </div>
        <Link href="/about" className="group mt-5 inline-flex min-h-11 items-center gap-2 font-semibold text-primary hover:underline">
          {more} <ArrowRight className="size-[1.125rem] motion-safe:transition-transform motion-safe:group-hover:translate-x-1" aria-hidden />
        </Link>
      </div>
      <div className="relative isolate aspect-[1.58] overflow-hidden rounded-[1.625rem] bg-[#0a1422] lg:aspect-[1.45]" aria-hidden>
        {photos.map((name, i) => (
          <div key={name} className="absolute inset-0 transition-opacity duration-500 data-[visible=false]:opacity-0" data-visible={i === active}>
            <CatalogImage src={"/images/honest-" + name + ".webp"} alt="" width={1400}
              sizes="(min-width:1024px) 52vw, 100vw" className="object-cover object-[96%_center]" />
          </div>
        ))}
      </div>
    </div>
  )
}
