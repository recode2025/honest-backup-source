'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { message as notice, Button, Form, Input, Result, Select, Upload, type UploadFile } from 'antd'
import { ArrowRight, Copy, FileDown, LockKeyhole, Mail, MapPin, MessageCircle, Phone, UploadCloud } from 'lucide-react'
import { motion } from 'motion/react'
import Image from 'next/image'
import { Link } from '@/i18n/routing'
import { type SiteInfo } from '@/lib/site'
import { drawingTypes, validDrawings } from '@/lib/drawings'
import Captcha from '@/components/Captcha'

type Props = { info: SiteInfo; options: { label: string; value: number }[]; selected?: number }

export default function ContactClient({ info, options, selected }: Props) {
  const t = useTranslations('Site')
  const [message, holder] = notice.useMessage()
  const [form] = Form.useForm()
  const [files, setFiles] = useState<UploadFile[]>([])
  const [attempt, setAttempt] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const required = { required: true, whitespace: true, message: t('required') }

  async function submit(values: Record<string, string | number>) {
    if (submitting) return
    if (!values.captchaToken) return message.warning(t('codeFail'))
    const data = new FormData()
    for (const [key, value] of Object.entries(values)) if (value) data.append(key, String(value))
    for (const file of files) if (file.originFileObj) data.append('drawings', file.originFileObj, file.name)
    setSubmitting(true)
    try {
      const response = await fetch('/api/contact', { method: 'POST', body: data })
      if (!response.ok) {
        const { code } = await response.json()
        const key = ['contactRequired', 'productGone', 'badUpload', 'later'].includes(code) ? code : code === 'captcha' ? 'codeFail' : 'sendFailed'
        message.error(t(key))
        setAttempt(n => n + 1)
        return
      }
      setDone(true)
      setFiles([])
      form.resetFields()
      requestAnimationFrame(() => { panel.current?.scrollIntoView({ block: 'start' }); panel.current?.focus({ preventScroll: true }) })
    } catch {
      message.error(t('sendFailed'))
      setAttempt(n => n + 1)
    } finally { setSubmitting(false) }
  }

  return (
    <div className="wrap contact-grid">
      {holder}
      <aside className="contact-panel">
        <h2>{info.company}</h2>
        <dl>{info.phone && <div><dt><Phone />{t('phone')}</dt><dd><a href={'tel:' + info.phone.replace(/[^+\d]/g, '')}>{info.phone}</a></dd></div>}
          {info.email && <div><dt><Mail />{t('email')}</dt><dd><a href={'mailto:' + info.email}>{info.email}</a></dd></div>}
          {info.address && <div><dt><MapPin />{t('address')}</dt><dd>{info.address}
            <button type="button" aria-label={t('copyAddress')} title={t('copyAddress')} onClick={async () => {
              try { await navigator.clipboard.writeText(info.address); message.success(t('copied')) }
              catch { window.prompt(t('copyAddress'), info.address) }
            }}><Copy size={15} /></button>
          </dd></div>}
          {(info.wechat || info.wechatQr) && <div><dt><MessageCircle />{t('wechat')}</dt><dd>{info.wechat}
            {info.wechatQr && <Image src={info.wechatQr} alt={t('wechat')} width={112} height={112} unoptimized />}</dd></div>}
        </dl>
        {info.profileUrl && <a className="more-link" href={info.profileUrl} target="_blank" rel="noopener"><FileDown size={18} />{t('profile')}</a>}
      </aside>
      <div className="inquiry-panel" ref={panel} tabIndex={-1}>
        {done ? <motion.div initial={{ y: 8 }} animate={{ y: 0 }} role="status">
          <Result status="success" title={t('sent')} subTitle={t('sentNote')} extra={[
            <Button key="again" type="primary" onClick={() => setDone(false)}>{t('again')}</Button>,
            <Link key="products" href="/products">{t('viewProducts')}</Link>,
          ]} />
        </motion.div> : <>
          <h2>{t('inquiryTitle')}</h2>
          <Form form={form} onFinish={submit} layout="vertical" requiredMark={false} initialValues={{ productId: selected }} scrollToFirstError={{ focus: true }}>
            <div className="form-pair">
              <Form.Item label={t('name')} name="name" rules={[required]}><Input placeholder={t('nameHint')} autoComplete="name" maxLength={80} /></Form.Item>
              <Form.Item label={t('company')} name="company"><Input placeholder={t('optional')} autoComplete="organization" maxLength={200} /></Form.Item>
            </div>
            <div className="form-pair">
              <Form.Item label={t('email')} name="email" dependencies={['wechat']} rules={[
                { type: 'email', message: t('invalidEmail') },
                ({ getFieldValue }) => ({ validator: (_, value) => value?.trim() || getFieldValue('wechat')?.trim() ? Promise.resolve() : Promise.reject(new Error(t('contactRequired'))) }),
              ]}><Input placeholder="name@company.com" autoComplete="email" maxLength={254} inputMode="email" /></Form.Item>
              <Form.Item label={t('wechat')} name="wechat"><Input placeholder={t('optional')} maxLength={80} /></Form.Item>
            </div>
            <Form.Item label={t('product')} name="productId">
              <Select allowClear options={options} showSearch={{ optionFilterProp: 'label' }} placeholder={t('optional')} />
            </Form.Item>
            <Form.Item label={t('message')} name="message" rules={[required]}>
              <Input.TextArea autoSize={{ minRows: 4, maxRows: 12 }} maxLength={5000} placeholder={t('messageHint')} />
            </Form.Item>
            <Form.Item label={t('drawing')} className="drawing-upload" extra={<span><LockKeyhole size={13} />{t('private')}</span>}>
              <Upload.Dragger accept={drawingTypes.map(ext => '.' + ext).join(',')} multiple fileList={files}
                beforeUpload={(_, batch) => {
                  if (validDrawings([...files, ...batch])) return false
                  message.error({ key: 'files', content: t('badUpload') })
                  return Upload.LIST_IGNORE
                }} onChange={({ fileList }) => setFiles(fileList)}>
                <UploadCloud size={27} strokeWidth={1.6} /><b>{t('upload')}</b><small>{t('uploadHint')}</small>
              </Upload.Dragger>
            </Form.Item>
            <Captcha key={attempt} labels={{ code: t('code'), refresh: t('newCode'), required: t('required'), retry: t('retry'), loading: t('loadingCode') }} />
            <Button type="primary" size="large" htmlType="submit" loading={submitting} shape="round" icon={<ArrowRight size={18} />} iconPlacement="end">{t('inquire')}</Button>
          </Form>
        </>}
      </div>
    </div>
  )
}
