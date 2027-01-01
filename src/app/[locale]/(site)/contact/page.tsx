import { getTranslations } from 'next-intl/server'
import { getSiteConfig } from '@/lib/config'
import { type LocalePage, products, siteInfo, sectionMeta } from '@/lib/site'
import { PageIntro } from '@/components/site/Shared'
import ContactClient from './ContactClient'
import './contact.css'

export const generateMetadata = sectionMeta('contact')

export default async function ContactPage({ params, searchParams }: LocalePage & { searchParams: Promise<{ product?: string }> }) {
  const { locale } = await params
  const [t, info, config, list, query] = await Promise.all([getTranslations('Site'), siteInfo(locale), getSiteConfig(), products(locale), searchParams])
  const selected = list.find(item => item.id === Number(query.product))?.id
  return <>
    <PageIntro title={t('contact')} intro={t('contactIntro')} image={config.hero_contact_bg} />
    <ContactClient key={selected || 0} info={info} options={list.map(({ name, id }) => ({ label: name, value: id }))} selected={selected} />
  </>
}
