'use client'

import { useEffect, useState } from 'react'
import { Form, Input, Spin } from 'antd'
import { RefreshCw, ShieldCheck } from 'lucide-react'
import Image from 'next/image'

type Labels = { code: string; refresh: string; required: string; retry: string; loading: string }

export default function Captcha({ labels, compact = false }: { labels?: Labels; compact?: boolean }) {
  const strings = labels || { code: '验证码', refresh: '更换验证码', required: '请输入验证码', retry: '点击重试', loading: '正在加载验证码' }
  const [image, setImage] = useState('')
  const [attempt, setAttempt] = useState(0)
  const form = Form.useFormInstance()
  useEffect(() => {
    const controller = new AbortController()
    form.setFieldsValue({ captchaToken: '', captchaInput: '' })
    fetch('/api/auth/captcha', { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (controller.signal.aborted) return
        form.setFieldValue('captchaToken', result.token)
        setImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(result.svg))
      }).catch(() => { if (!controller.signal.aborted) setImage('error') })
    return () => controller.abort()
  }, [attempt, form])

  return (
    <>
      <Form.Item name="captchaToken" hidden><Input /></Form.Item>
      <div className={'code-entry' + (compact ? ' code-compact' : '')}>
        <Form.Item label={compact ? undefined : strings.code} name="captchaInput" rules={[{ required: true, whitespace: true, message: strings.required }]}>
          <Input prefix={compact && <ShieldCheck size={18} />} autoComplete="off" autoCapitalize="none" aria-label={strings.code} placeholder={strings.code} maxLength={4} />
        </Form.Item>
        <button type="button" className="code-image" aria-label={strings.refresh} title={strings.refresh}
          onClick={() => { setImage(''); setAttempt(n => n + 1) }}>
          {!image ? <Spin size="small" aria-label={strings.loading} /> : image === 'error' ? strings.retry :
            <Image src={image} unoptimized width={118} height={42} alt={strings.code} />}
          <RefreshCw size={14} aria-hidden />
        </button>
      </div>
    </>
  )
}
