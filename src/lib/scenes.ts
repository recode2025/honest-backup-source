import { getTranslations } from 'next-intl/server'
import { getSiteConfig } from './config'
import { getLocalizedContent } from '@/utils/locale'

export async function factoryScenes(locale: string) {
  const [t, config] = await Promise.all([getTranslations({ locale, namespace: 'Site' }), getSiteConfig()])
  const keys = ['machining', 'sheetMetal', 'assembly', 'inspection']
  return keys.map((key, i) => ({
    key, image: config['home_capability_image_' + (i + 1)] || '/media/photo-9571.webp',
    title: getLocalizedContent(config['capItem' + (i + 1)], locale) || t(key),
    text: getLocalizedContent(config['capDesc' + (i + 1)], locale) || t(key + 'Details'),
  }))
}
