'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Alert, Button, Checkbox, Form, Input } from 'antd'
import { ArrowLeft, ArrowRight, LockKeyhole, UserRound } from 'lucide-react'
import { motion } from 'motion/react'
import Brand from '@/components/Brand'
import Captcha from '@/components/Captcha'
import Photo from '@/components/site/Photo'

type Credentials = { username: string; password: string; captchaInput: string; captchaToken: string; rememberMe: boolean }

export default function LoginForm({ logo, company }: { logo: string; company: string }) {
  const [loading, setLoading] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')

  async function login(fields: Credentials) {
    if (!fields.captchaToken) { setError('请刷新验证码'); return }
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || '登录失败，请重试')
      window.location.replace(result.role === 'admin' ? '/manager/dashboard' : '/manager/products')
    } catch (err) {
      setError(err instanceof Error ? err.message : '网络不可用，请稍后再试')
      setAttempt(n => n + 1)
      setLoading(false)
    }
  }

  return (
    <div className="sign-in">
      <motion.div className="sign-photo" initial={{ scale: 1.065 }} animate={{ scale: 1 }} transition={{ duration: 2, ease: [.2,.73,.21,1] }}>
        <Photo src="/media/photo-9507.webp" alt="" sizes="100vw" priority />
      </motion.div>
      <header><Brand src={logo} /><Link href="/zh"><ArrowLeft size={16} />返回官网</Link></header>
      <div className="sign-layout">
        <div className="sign-caption"><span>HONEST INDUSTRIES</span><h1>网站管理</h1><p>{company}</p></div>
        <motion.section className="sign-panel" initial={{ y: 15 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 225, damping: 28 }}>
          <h2>登录后台</h2>
          <p>使用你的管理账号继续</p>
          {error && <Alert type="error" title={error} showIcon />}
          <Form onFinish={login} layout="vertical" requiredMark={false} size="large" disabled={loading}>
            <Form.Item name="username" rules={[{ required: true, whitespace: true, message: '请输入账号' }]}>
              <Input aria-label="账号" prefix={<UserRound size={18} />} placeholder="账号" autoComplete="username" maxLength={80} />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password aria-label="密码" prefix={<LockKeyhole size={18} />} placeholder="密码" autoComplete="current-password" maxLength={128} />
            </Form.Item>
            <Captcha key={attempt} compact />
            <Form.Item name="rememberMe" valuePropName="checked"><Checkbox>7 天内保持登录</Checkbox></Form.Item>
            <Button loading={loading} htmlType="submit" type="primary" block iconPlacement="end" icon={<ArrowRight size={18} />}>登录</Button>
          </Form>
        </motion.section>
      </div>
      <footer>{company}</footer>
    </div>
  )
}
