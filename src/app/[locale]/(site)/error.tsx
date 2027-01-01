'use client'
import { Button, Result } from 'antd'
import { useTranslations } from 'next-intl'

export default function SiteError({ reset }: { reset: () => void }) {
  const t = useTranslations('Site')
  return <div className="empty-page"><Result status="error" title={t('error')}
    extra={<Button type="primary" onClick={reset}>{t('retry')}</Button>} /></div>
}
