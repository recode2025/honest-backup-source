'use client';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { afterLogin } from '@/lib/manager-destination';
import { Brand } from '@/components/Brand';
import Captcha, { type CaptchaRef } from '@/components/Captcha';
import { Field } from '@/components/admin/ManagerUI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AdminLogin() {
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const captchaRef = useRef<CaptchaRef>(null);

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const values = new FormData(event.currentTarget);
    const username = String(values.get('username') || '').trim();
    if (!username) return setError('请输入用户名');
    if (!captchaToken || !captchaInput.trim()) return setError('请填写图片中的验证码');
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username, password: values.get('password'), captchaToken,
          captchaInput: captchaInput.trim(), rememberMe: values.has('rememberMe'),
        }),
      });
      const result = await response.json();
      if (response.ok && result.success) {
        window.location.replace(afterLogin(result.role, new URLSearchParams(window.location.search)));
        return;
      }
      setError(result.message || '登录失败，请检查账号信息后重试');
    } catch {
      setError('无法连接服务器，请稍后重试');
    }
    setPending(false);
    captchaRef.current?.refresh();
  }

  return (
    <main className="grid min-h-dvh bg-card lg:grid-cols-[1.12fr_1fr]">
      <div aria-hidden className="relative hidden overflow-hidden bg-[#070e17] lg:block">
        <div className="absolute inset-0 bg-[url('/images/honest-milling.webp')] bg-cover bg-position-[75%_center]" />
        <div className="absolute inset-0 bg-linear-to-t from-[#070e17]/95 via-transparent to-[#070e17]/20" />
        <div className="absolute inset-x-12 bottom-12 flex items-center gap-3 text-xs font-semibold tracking-[.18em] text-white">
          <span className="flex -skew-x-[22deg] gap-[3px] text-[#70adff]">
            <i className="h-3.5 w-[5px] bg-current opacity-50" /><i className="h-3.5 w-[5px] bg-current opacity-75" /><i className="h-3.5 w-[5px] bg-current" />
          </span>
          HONEST PRECISION MACHINING
        </div>
      </div>
      <div className="flex min-w-0 flex-col px-5 py-5 sm:px-10 sm:py-8">
        <Link href="/zh" className="inline-flex min-h-11 items-center gap-2 self-end rounded-md text-sm text-muted-foreground hover:text-primary">
          <ArrowLeft className="size-4" aria-hidden />返回官网
        </Link>
        <div className="mx-auto my-auto w-full max-w-[23rem] py-8 lg:pb-20">
          <Brand />
          <h1 className="mt-8 mb-7 text-[1.75rem] leading-tight font-bold tracking-tight text-balance sm:text-[2rem]">登录管理后台</h1>
          <form onSubmit={login} className="grid min-w-0 grid-cols-1 gap-5">
            <Field label="用户名" htmlFor="username">
              <Input className="h-12 rounded-xl bg-muted/40" id="username" name="username"
                placeholder="请输入用户名" autoComplete="username" autoCapitalize="none" required />
            </Field>
            <Field label="密码" htmlFor="password">
              <div className="relative">
                <Input className="h-12 rounded-xl bg-muted/40 pr-12" id="password" name="password" placeholder="请输入密码"
                  autoComplete="current-password" type={visible ? 'text' : 'password'} required />
                <Button type="button" size="icon" variant="ghost" className="absolute top-0.5 right-1 size-11 text-muted-foreground"
                  aria-label={visible ? '隐藏密码' : '显示密码'} onClick={() => setVisible(!visible)}>
                  {visible ? <EyeOff className="size-[1.125rem]" /> : <Eye className="size-[1.125rem]" />}
                </Button>
              </div>
            </Field>
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-medium">验证码</legend>
              <Captcha ref={captchaRef} onTokenChange={setCaptchaToken} onInputChange={setCaptchaInput} />
            </fieldset>
            <label className="-my-2 inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" name="rememberMe" className="size-[1.0625rem] accent-primary" />
              保持登录
            </label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={pending} className="h-12 rounded-full text-base font-semibold">
              {pending && <LoaderCircle className="motion-safe:animate-spin" />}
              {pending ? '正在登录…' : '登录'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
