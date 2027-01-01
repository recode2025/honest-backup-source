'use client'
import { Result } from 'antd'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/routing'

export default function NotFound() {
  const t = useTranslations('Site')
  return <div className="empty-page"><Result title="404" subTitle={t('missing')}
    extra={<Link className="site-action" href="/">{t('back')}</Link>} /></div>
}
