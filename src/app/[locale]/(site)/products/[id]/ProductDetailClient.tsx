'use client'

import { useState } from 'react'
import { Image } from 'antd'
import { ExpandOutlined } from '@ant-design/icons'
import { useTranslations } from 'next-intl'
import { imageFit } from '@/components/site/ProductCard'
import Photo from '@/components/site/Photo'

export default function ProductDetailClient({ name, images }: { name: string; images: string[] }) {
  const t = useTranslations('Site')
  const [current,setCurrent] = useState(0)
  const [open,setOpen] = useState(false)
  const [start,setStart] = useState<number | null>(null)
  const src = images[current] || '/media/photo-9416.webp'
  const length = images.length

  function move(step: number) {
    if (length > 1) setCurrent(v => (v + step + length) % length)
  }
  return (
    <div className="product-gallery" onKeyDown={event => {
      if (open) return
      if (event.key === 'ArrowLeft') move(-1)
      if (event.key === 'ArrowRight') move(1)
    }}>
      <button type="button" className="gallery-stage" onClick={() => setOpen(true)} aria-label={t('gallery')}
        onTouchStart={e => setStart(e.touches[0].clientX)}
        onTouchEnd={e => {
          if (start !== null) {
            const delta = e.changedTouches[0].clientX - start
            if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1)
          }
          setStart(null)
        }}>
        <Photo key={src} src={src} alt={name} className={imageFit(src)} sizes="(max-width: 810px) 94vw, 50vw" priority />
        <span className="gallery-expand"><ExpandOutlined /></span>
      </button>
      {length > 1 && <div className="thumbnail-list">
        {images.map((url,index) => <button key={url} type="button" className="press" aria-label={t('slide',{ n:index+1 })}
          onClick={() => setCurrent(index)} aria-pressed={current === index}>
          <Photo src={url} alt="" sizes="100px" className={imageFit(url)} />
        </button>)}
      </div>}
      <Image.PreviewGroup items={length ? images : [src]} preview={{ open, onOpenChange: setOpen, current, onChange: setCurrent }} />
    </div>
  )
}
