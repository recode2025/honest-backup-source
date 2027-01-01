'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { CloseOutlined, CaretRightFilled, PauseOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { Chevron } from './Icons'
import Photo from './Photo'

export type Scene = { title: string; text: string; image: string; key: string }

export default function FactoryTour({ scenes, start = 0, className = '', onOpenChange }: {
  scenes: Scene[]; start?: number; className?: string; onOpenChange?: (open: boolean) => void
}) {
  const t = useTranslations('Site')
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const [visible, setVisible] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [touchStart, setTouchStart] = useState<number>()
  const length = scenes.length
  const scene = scenes[index]

  useEffect(() => {
    if (!playing || !visible) return
    const id = window.setTimeout(() => {
      if (index < length - 1) setIndex(index + 1)
      else setPlaying(false)
    }, 5600)
    return () => clearTimeout(id)
  }, [playing, index, visible, length])

  if (!scene) return null
  function show() {
    setIndex(start)
    setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    setVisible(true)
    onOpenChange?.(true)
    dialog.current?.showModal()
  }
  function navigate(next: number) {
    setPlaying(false)
    setIndex((next + length) % length)
  }

  return (
    <>
      <button className={'tour-trigger press ' + className} onClick={show}>
        <span><CaretRightFilled /></span>{t('tour')}
      </button>
      <dialog ref={dialog} className="factory-tour" onClose={() => { setVisible(false); setPlaying(false); onOpenChange?.(false) }}
        aria-label={t('tour')} onKeyDown={event => {
          event.stopPropagation()
          if (event.key === 'ArrowLeft') navigate(index - 1)
          if (event.key === 'ArrowRight') navigate(index + 1)
        }}>
        {visible && <>
          <div className="tour-stage" onTouchStart={event => setTouchStart(event.touches[0].clientX)}
            onTouchEnd={event => {
              if (touchStart === undefined) return
              const delta = event.changedTouches[0].clientX - touchStart
              if (Math.abs(delta) > 48) navigate(index + (delta < 0 ? 1 : -1))
              setTouchStart(undefined)
            }}>
            {scenes.map((s, n) => <div className={'tour-frame' + (n === index ? ' showing' : '')} key={s.key}>
              <Photo src={s.image} alt={s.title} sizes="100vw" />
            </div>)}
          </div>
          <div className="tour-head wrap">
            <span>HONEST <i /> {t('tour')}</span>
            <Button shape="circle" type="text" icon={<CloseOutlined />} aria-label={t('close')} onClick={() => dialog.current?.close()} />
          </div>
          <div className="tour-footer wrap">
            <div className="tour-caption" aria-live="polite" key={scene.key}>
              <p>{String(index + 1).padStart(2, '0')} / {String(length).padStart(2, '0')}</p>
              <h2>{scene.title}</h2>
              <div>{scene.text}</div>
            </div>
            <div className="tour-toolbar">
              <Button shape="circle" type="text" aria-label={playing ? t('pause') : t('play')}
                onClick={() => { if (!playing && index === length - 1) setIndex(0); setPlaying(!playing) }}
                icon={playing ? <PauseOutlined /> : <CaretRightFilled />} />
              <div className="tour-seek">
                {scenes.map((s, n) => <button key={s.key} title={s.title} aria-label={s.title} aria-current={index === n ? 'step' : undefined} data-seen={n < index}
                  onClick={() => navigate(n)}><span className={playing && index === n ? 'progressing' : ''} /></button>)}
              </div>
              <Button type="text" shape="circle" aria-label={t('prev')} onClick={() => navigate(index - 1)} icon={<Chevron style={{ transform:'rotate(180deg)' }} />} />
              <Button type="text" shape="circle" aria-label={t('next')} onClick={() => navigate(index + 1)} icon={<Chevron />} />
            </div>
          </div>
        </>}
      </dialog>
    </>
  )
}
