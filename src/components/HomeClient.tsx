"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { useTranslations } from "next-intl"
import { ArrowRight, ChevronLeft, ChevronRight, FileUp } from "lucide-react"
import { gsap } from "gsap"
import { motion, useReducedMotion } from "motion/react"
import { Link } from "@/i18n/routing"
import { Button } from "@/components/ui/button"
import SectionMark from "./SectionMark"
import CatalogImage from "./CatalogImage"
import styles from "./hero.module.css"

const processes = ["milling", "turning", "hobbing"].map(name => "/images/honest-" + name + ".webp")

export default function HomeClient({ title, description, image }: {
  title?: string; description: string; image?: string
}) {
  const t = useTranslations("Home")
  const [index, setIndex] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const reduced = useReducedMotion()
  const slides = image ? [image] : processes
  const current = image ? 0 : index
  const part = image ? title || t("heroTitle") : t("part" + (current + 1))

  useLayoutEffect(() => {
    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const shot = stage.current?.children[current]
      if (!shot) return
      gsap.fromTo(shot, { scale: 1.035 }, {
        scale: 1, ease: "power2.out", duration: 1.1, clearProps: "transform",
      })
    })
    return () => media.revert()
  }, [current])

  function change(offset: number) {
    setIndex(i => (i + offset + processes.length) % processes.length)
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
    event.preventDefault()
    const next = (current + (event.key === "ArrowRight" ? 1 : -1) + processes.length) % processes.length
    setIndex(next)
    if ((event.target as Element).hasAttribute("data-shot")) {
      event.currentTarget.querySelectorAll<HTMLButtonElement>("[data-shot]")[next]?.focus()
    }
  }

  return (
    <section className={styles.hero} aria-labelledby="hero-heading" data-custom={image ? "" : undefined}
      onTouchStart={e => {
        const start = e.touches[0]
        touch.current = !image && e.touches.length === 1 ? { x: start.clientX, y: start.clientY } : null
      }}
      onTouchCancel={() => { touch.current = null }}
      onTouchEnd={e => {
        const start = touch.current
        touch.current = null
        if (!start) return
        const end = e.changedTouches[0]
        const dx = end.clientX - start.x
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(end.clientY - start.y) * 1.5) change(dx > 0 ? -1 : 1)
      }}>
      <div className={styles.media} ref={stage}>
        {slides.map((src, i) => (
          <div key={src} className={styles.shot} aria-hidden={current !== i} data-active={current === i}>
            <CatalogImage src={src} alt={current === i ? part : ""} width={1920}
              sizes="100vw" preload={i === 0} className="object-cover" />
          </div>
        ))}
      </div>
      <div className={"site-width " + styles.inner}>
        <div className={styles.copy}>
          <SectionMark inverse>Precision Machining</SectionMark>
          <h1 id="hero-heading" className={title ? styles.customTitle : styles.title}>{title || t("heroTitle")}</h1>
          <p className={styles.description}>{description}</p>
          <div className={styles.actions}>
            <Button asChild className={styles.explore}>
              <Link href="/products">{t("exploreProducts")} <ArrowRight aria-hidden /></Link>
            </Button>
            <Button asChild variant="ghost" className={styles.quote}>
              <Link href="/contact#inquiry"><FileUp aria-hidden />{t("drawingQuote")}</Link>
            </Button>
          </div>
        </div>
        {!image && (
          <div role="group" aria-label={t("gallery")} className={styles.controls} onKeyDown={onKey}>
            <div className={styles.choices}>
              {processes.map((src, i) => (
                <button type="button" key={src} data-shot="" aria-pressed={current === i}
                  onClick={() => setIndex(i)} aria-label={t("part" + (i + 1)) + " · " + t("method" + (i + 1))}>
                  <span className={styles.thumbnail}><CatalogImage src={src} alt="" width={160} sizes="76px" /></span>
                  {current === i && <motion.span className={styles.selection} aria-hidden
                    layoutId="active-machine" transition={{ duration: reduced ? 0 : .26, ease: "easeOut" }} />}
                </button>
              ))}
            </div>
            <div className={styles.caption} aria-live="polite" aria-atomic="true">
              <strong>{part}</strong><span>{t("method" + (current + 1))}</span>
            </div>
            <div className={styles.arrows}>
              <button type="button" onClick={() => change(-1)} aria-label={t("previous")}><ChevronLeft aria-hidden /></button>
              <button type="button" onClick={() => change(1)} aria-label={t("next")}><ChevronRight aria-hidden /></button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
