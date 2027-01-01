import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Brand from '@/components/Brand'
import { currentUser } from '@/lib/auth'
import { siteInfo } from '@/lib/site'
import photo from '../../../../public/media/photo-9507.webp'
import LoginForm from './LoginForm'
import './login.css'

export const metadata = { title: '登录后台 · 奥内斯特' }

export default async function LoginPage() {
  const user = await currentUser()
  if (user) redirect(user.role === 'admin' ? '/manager/dashboard' : '/manager/products')
  const { logo, company } = await siteInfo('zh')
  return (
    <div className="sign-in">
      <div className="sign-photo">
        <Image src={photo} alt="" fill sizes="(max-width: 900px) 100vw, 78vw" quality={88} preload placeholder="blur" />
      </div>
      <header>
        <Brand src={logo} />
        <Link href="/zh" prefetch={false}><ArrowLeft size={16} />返回官网</Link>
      </header>
      <main className="sign-layout">
        <div className="sign-caption"><span>HONEST INDUSTRIES</span><h1>网站管理</h1><p>{company}</p></div>
        <section className="sign-panel" aria-labelledby="login-title">
          <h2 id="login-title">登录后台</h2>
          <p>使用你的管理账号继续</p>
          <LoginForm />
        </section>
      </main>
      <footer>{company}</footer>
    </div>
  )
}
