'use client'

import { useMotionPreference } from './useMotionPreference'

import { useEffect, useRef, useState } from 'react'
import { Button } from 'antd'
import { Pause, Play } from 'lucide-react'
import { useTranslations } from 'next-intl'
import {
  motion, useInView, useMotionValue, useScroll, useSpring, useTransform,
} from 'motion/react'
import { Link } from '@/i18n/routing'
import type { Slide } from '@/lib/site'
import Photo from './Photo'
import FactoryTour, { type Scene } from './FactoryTour'
import { Arrow, Chevron } from './Icons'

const number = (n: number) => String(n).padStart(2, '0')
const cycle = 12000
const spring = { stiffness: 105, damping: 23, mass: .86 }
const ease = [.22, .76, .25, 1] as const

function moveTo(node: HTMLDivElement | null, index: number, count: number, reduce: boolean) {
  if (!node || !node.clientWidth) return
  const next = (index + count) % count
  const jump = Math.abs(node.scrollLeft / node.clientWidth - next) > 1.1
  node.scrollTo({ left: next * node.clientWidth, behavior: reduce || jump ? 'instant' : 'smooth' })
}

export default function Hero({ slides, scenes }: { slides: Slide[]; scenes: Scene[] }) {
  const t = useTranslations('Site')
  const track = useRef<HTMLDivElement>(null)
  const section = useRef<HTMLElement>(null)
  const [current, setCurrent] = useState(0)
  const [ready, setReady] = useState(false)
  const [paused, setPaused] = useState(false)
  const [tour, setTour] = useState(false)
  const [activeTab, setActiveTab] = useState(true)
  const reduce = useMotionPreference()
  const visible = useInView(section, { amount: .5, initial: true })
  const count = slides.length
  const playing = !reduce && !paused && !tour && visible && activeTab && count > 1
  const dx = useMotionValue(0)
  const dy = useMotionValue(0)
  const x = useSpring(dx, spring)
  const y = useSpring(dy, spring)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start','end start'] })
  const camera = useTransform(scrollYProgress, [0, 1], [1, 1.115])
  const float = useTransform(scrollYProgress, [0, 1], ['0%', '19%'])
  const copyY = useTransform(scrollYProgress, [0, .7], [0, -48])
  const controlsOpacity = useTransform(scrollYProgress, [0, .3], [1, 0])

  useEffect(() => {
    function tabChange() { setActiveTab(!document.hidden) }
    document.addEventListener('visibilitychange', tabChange)
    return () => document.removeEventListener('visibilitychange', tabChange)
  }, [])

  // Delay the next full-resolution frame until after the initial paint.
  useEffect(() => {
    if (ready || !playing) return
    const timer = setTimeout(() => setReady(true), 3200)
    return () => clearTimeout(timer)
  }, [ready, playing])

  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      if (!document.querySelector('[role="dialog"], .language-popup')) {
        moveTo(track.current, current + 1, count, false)
      } else setPaused(true)
    }, cycle)
    return () => clearTimeout(id)
  }, [playing, current, count])

  function go(index: number) {
    setReady(true)
    setPaused(true)
    moveTo(track.current, index, count, !!reduce)
  }

  if (!count) return null
  return (
    <section ref={section} aria-label={t('slides')} className="home-hero"
      onPointerMove={event => {
        if (reduce || event.pointerType !== 'mouse' || !visible) return
        dx.set((.5 - event.clientX / window.innerWidth) * 22)
        dy.set((.5 - event.clientY / window.innerHeight) * 15)
      }}
      onPointerLeave={() => { dx.set(0); dy.set(0) }}
      onKeyDown={event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
          event.preventDefault()
          go(current + (event.key === 'ArrowRight' ? 1 : -1))
        }
      }}>
      <div ref={track} className="hero-track" onTouchStart={() => { setReady(true); setPaused(true) }}
        onWheel={event => { if (Math.abs(event.deltaX) > 8) { setReady(true); setPaused(true) } }}
        onFocusCapture={event => { if (event.target.matches(':focus-visible')) setPaused(true) }}
        onScroll={({ currentTarget: node }) => {
          const index = Math.round(node.scrollLeft / node.clientWidth)
          if (index >= 0 && index < count && index !== current) setCurrent(index)
        }}>
        {slides.map((slide, index) => {
          const Heading = index === 0 ? motion.h1 : motion.h2
          const selected = current === index
          const reveal = (delay: number) => ({
            initial: index === 0 ? false as const : { opacity: 0, y: 18 },
            animate: { opacity: selected ? 1 : 0, y: selected || reduce ? 0 : 18 },
            transition: { duration: reduce ? .01 : .64, delay: selected && !reduce ? delay : 0, ease },
          })
          return (
            <article key={slide.id} className="hero-slide" aria-hidden={!selected} inert={!selected}>
              <motion.div className="hero-camera" style={reduce ? {} : { scale: camera, y: float }}>
                <motion.div className="hero-visual" style={reduce ? {} : { x, y }} initial={{ scale: 1.1 }}
                  animate={{ scale: selected && !reduce ? 1.025 : 1.1 }}
                  transition={{ duration: reduce ? 0 : 2.3, ease }}>
                  {(index === 0 || selected || (ready && Math.abs(index - current) <= 1)) &&
                    <Photo src={slide.image} alt="" sizes="100vw" priority={index === 0} />}
                </motion.div>
              </motion.div>
              <div className="wrap hero-inner">
                <motion.div className="hero-copy" style={reduce ? {} : { y: copyY }}>
                  <motion.p className="eyebrow" {...reveal(.03)}>{slide.eyebrow}</motion.p>
                  <Heading {...reveal(.1)}>{slide.title}</Heading>
                  <motion.p className="hero-description" {...reveal(.17)}>{slide.description}</motion.p>
                  <motion.div className="hero-links" {...reveal(.23)}>
                    <Link href={slide.href} className="site-action press">{slide.action} <Arrow /></Link>
                    {index === 0 ? <FactoryTour scenes={scenes} onOpenChange={setTour} /> :
                      <Link href="/contact" className="hero-more press">{t('quote')}<Chevron /></Link>}
                  </motion.div>
                </motion.div>
              </div>
            </article>
          )
        })}
      </div>
      {count > 1 && <motion.div className="hero-controls wrap" style={reduce ? {} : { opacity: controlsOpacity }}>
        <div className="hero-switch">
          <div className="hero-arrows">
            <Button shape="circle" type="text" icon={<Chevron style={{ transform: 'rotate(180deg)' }} />} onClick={() => go(current - 1)} aria-label={t('prev')} />
            <Button shape="circle" type="text" icon={<Chevron />} onClick={() => go(current + 1)} aria-label={t('next')} />
          </div>
          <div className="hero-position" aria-live={playing ? 'off' : 'polite'}>
            <b>{number(current + 1)}</b>
            <div className="hero-steps">{slides.map((slide, index) => (
              <button type="button" key={slide.id} aria-pressed={current === index} onClick={() => go(index)}
                aria-label={t('slide', { n: index + 1 })}>
                <span>{current === index && <motion.i key={String(playing)}
                  initial={{ scaleX: playing ? 0 : 1 }} animate={{ scaleX: 1 }}
                  transition={{ duration: playing ? cycle / 1000 : 0, ease:'linear' }} />}</span>
              </button>
            ))}</div>
            <span>{number(count)}</span>
            {!reduce && <button type="button" className="toggle-rotation" aria-label={paused ? t('play') : t('pause')} onClick={() => setPaused(p => !p)}>
              {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
            </button>}
          </div>
        </div>
        <a className="hero-discover" href="#explore" aria-label={t('discover')}><Arrow /></a>
        <div className="hero-previews">
          {slides.map((slide, index) => (
            <motion.button type="button" key={slide.id} aria-label={slide.title} title={slide.title}
              whileHover={reduce ? {} : { y: -4 }} whileTap={reduce ? {} : { scale: .96 }}
              onClick={() => go(index)} aria-pressed={current === index}>
              <Photo src={slide.image} alt="" sizes="112px" />
              {current === index && <motion.span layoutId="active-frame" transition={{ type:'spring',stiffness:360,damping:35 }} />}
            </motion.button>
          ))}
        </div>
      </motion.div>}
    </section>
  )
}
