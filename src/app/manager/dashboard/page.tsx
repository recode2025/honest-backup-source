'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Box, ChevronDown, ChevronRight, FileText, Mail, MailCheck, MailMinus, RefreshCw, Send } from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState, Field, LoadError, LoadingState, ManagerPage, Panel, useManagerData } from '@/components/admin/ManagerUI';
import type { MailStatus } from '@/lib/mail-settings';
import { writeContent } from '@/components/admin/ContentUI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface DashboardStats {
  onlineUsers: number;
  todayViews: number;
  totalViews: number;
  productCount: number;
  newsCount: number;
  inquiryCount: number;
  dailyStats: { date: string; count: number }[];
  recentInquiries: {
    id: number;
    name: string;
    email: string;
    company?: string;
    wechat?: string;
    message: string;
    status: string;
    createdAt: string;
  }[];
}

const summaries = [
  { label: '未读询盘', key: 'inquiryCount', path: 'inquiries', icon: Mail },
  { label: '产品总数', key: 'productCount', path: 'products', icon: Box },
  { label: '新闻总数', key: 'newsCount', path: 'news', icon: FileText },
] as const;

const count = new Intl.NumberFormat('zh-CN');
const stamp = new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });

function Traffic({ stats }: { stats: DashboardStats }) {
  // The stats query groups PostgreSQL timestamps by UTC calendar date.
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setUTCDate(today.getUTCDate() - 6 + index);
    const key = day.toISOString().slice(0, 10);
    const views = stats.dailyStats.find(item => item.date.slice(0, 10) === key)?.count ?? 0;
    return { key, label: key.slice(5).replace('-', '/'), views };
  });
  const max = Math.max(1, ...days.map(day => day.views));

  return (
    <Panel title={<span className="flex min-h-11 items-center">访问概况</span>} className="flex flex-col">
      <dl className="grid grid-cols-3 gap-2 pt-1">
        {[
          ['当前在线', stats.onlineUsers],
          ['今日浏览', stats.todayViews],
          ['累计浏览', stats.totalViews],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{count.format(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <figure className="mt-6 flex flex-1 flex-col border-t pt-5">
        <figcaption className="mb-4 text-sm font-medium">近 7 天浏览量 <span className="text-xs text-muted-foreground">（按 UTC 日期统计）</span></figcaption>
        <ul className="grid min-h-44 flex-1 grid-cols-7 items-end gap-1 text-center text-xs tabular-nums">
          {days.map(({ key, label, views }) => (
            <li key={key} className="flex h-full flex-col justify-end gap-2">
              <span>{count.format(views)}<span className="sr-only">次</span></span>
              <div className={'mx-auto min-h-0.5 w-2/3 max-w-10 rounded-t-md motion-safe:transition-[height] ' + (views ? 'bg-primary' : 'bg-border')} style={{ height: (views / max) * 72 + '%' }} />
              <time dateTime={key} className="text-muted-foreground">{label}</time>
            </li>
          ))}
        </ul>
      </figure>
    </Panel>
  );
}

function NotificationLink() {
  const { data, error } = useManagerData<MailStatus>('/api/manager/mail');
  const Icon = data?.ready ? MailCheck : MailMinus;
  const label = error ? '查看设置' : !data ? '加载中…' : data.ready ? '已启用' : data.enabled ? '待配置' : '已暂停';
  return (
    <Link href="/manager/settings?section=email" className="group mt-4 flex min-h-12 items-center gap-2 rounded-xl bg-muted px-4 text-sm font-medium hover:text-primary">
      <Icon aria-hidden className="size-[1.125rem] text-primary" />
      邮件通知<span className="ml-auto text-muted-foreground">{label}</span>
      <ChevronRight aria-hidden className="size-4 text-muted-foreground group-hover:text-primary" />
    </Link>
  );
}

function Recent({ items }: { items: DashboardStats['recentInquiries'] }) {
  return (
    <Panel title="最新询盘" className="flex flex-col" actions={<Link href="/manager/inquiries" className="inline-flex min-h-11 items-center gap-1 text-sm text-primary hover:underline">查看全部<ChevronRight className="size-4" /></Link>}>
      {!items.length ? <EmptyState className="flex-1 justify-center" title="暂无询盘" description="收到的客户需求会显示在这里。" /> : (
        <ul className="grow divide-y">
          {items.map(item => (
            <li key={item.id}>
              <Link href={'/manager/inquiries?id=' + item.id} className="group -mx-2 block rounded-xl px-2 py-3 text-sm hover:bg-muted">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold group-hover:text-primary">{item.name}</span>
                  {item.status === 'unread' && <span className="shrink-0 text-xs font-medium text-primary">未读</span>}
                  <time className="ml-auto shrink-0 text-xs text-muted-foreground" dateTime={item.createdAt}>{stamp.format(new Date(item.createdAt))}</time>
                </div>
                {(item.company || item.email || item.wechat) && (
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{[item.company, item.email, item.wechat].filter(Boolean).join(' · ')}</p>
                )}
                <p className="mt-1 truncate text-muted-foreground">{item.message}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <NotificationLink />
    </Panel>
  );
}

function SearchEnginePush() {
  const { loading, error, data, refresh } = useManagerData<{ baidu_push_token?: string }>('/api/config');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const [hasSavedToken, setHasSavedToken] = useState(false);
  const configured = hasSavedToken || Boolean(data?.baidu_push_token);

  async function push(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const baiduToken = String(values.get('baiduToken') || '').trim();
    const urls = String(values.get('urls') || '').split('\n').map(line => line.trim()).filter(Boolean);
    if (!baiduToken && !configured) return setFailure('请填写百度推送 Token');
    if (!urls.length || urls.some(url => !URL.canParse(url) || !/^https?:\/\//i.test(url))) {
      return setFailure('请输入完整的 http 或 https 链接，每行一个');
    }
    setPending(true);
    setFailure('');
    try {
      if (baiduToken) {
        await writeContent('/api/config', { baidu_push_token: baiduToken });
        setHasSavedToken(true);
      }
      const response = await writeContent<{ result?: { error?: number; message?: string; success?: number } }>(
        '/api/seo/push', { baiduToken: baiduToken || undefined, urls: urls.join('\n') });
      if (response.result?.error) {
        setFailure(response.result.message || '推送失败，请检查站点地址与 Token');
      } else {
        toast.success(response.result?.success === undefined ? '推送已提交' : '百度已接收 ' + response.result.success + ' 个链接');
        form.reset();
      }
    } catch (error) {
      setFailure(error instanceof Error ? error.message : '推送失败，请重试');
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="group min-w-0 rounded-[1.25rem] border bg-card px-5 shadow-xs md:px-6">
      <summary className="flex min-h-16 items-center justify-between gap-3 rounded-lg text-base font-semibold">
        <span className="flex items-center gap-3"><Send className="size-[1.125rem] text-primary" aria-hidden />搜索引擎推送</span>
        <ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="pb-6 pt-2">
      {loading ? <LoadingState /> : error ? <LoadError message={error} retry={refresh} /> : (
        <form className="grid gap-4" onSubmit={push}>
          <div className="grid gap-4 md:grid-cols-[2fr_3fr]">
            <Field label="百度推送 Token" htmlFor="baiduToken" hint="可在百度站长平台获取。推送时会保存新填写的 Token。">
              <Input name="baiduToken" id="baiduToken" type="password" placeholder={configured ? '已保存，留空沿用原 Token' : '输入 Token'} autoComplete="off" required={!configured} />
            </Field>
            <Field label="推送链接" htmlFor="urls">
              <Textarea name="urls" id="urls" required rows={3} placeholder="每行填写一个完整链接" />
            </Field>
          </div>
          {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
          <Button type="submit" disabled={pending} className="justify-self-end"><Send />{pending ? '正在推送…' : '推送到百度'}</Button>
        </form>
      )}
      </div>
    </details>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, refresh } = useManagerData<DashboardStats>('/api/manager/dashboard/stats', 30_000);
  return (
    <ManagerPage title="仪表盘" description="查看网站访问情况、内容和待处理询盘。" actions={
      <Button type="button" variant="outline" disabled={loading} onClick={refresh}>
        <RefreshCw className={loading ? 'motion-safe:animate-spin' : ''} />刷新
      </Button>
    }>
      {loading && !data ? <LoadingState /> : error ? <LoadError message={error} retry={refresh} /> : data && (
        <>
          <div className="grid grid-cols-3 gap-2 sm:gap-5">
            {summaries.map(({ label, key, path, icon: Icon }) => (
              <Link key={key} href={'/manager/' + path} className="group grid gap-3 rounded-[1.25rem] border bg-card px-3 py-4 shadow-xs transition-colors hover:border-primary/50 sm:px-6 sm:py-5">
                <div className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-medium text-muted-foreground sm:gap-3 sm:text-[.9375rem]">
                  <span className="hidden size-10 place-items-center rounded-xl bg-primary/[.09] text-primary sm:grid">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  {label}
                  <ArrowUpRight className="ml-auto hidden size-4 group-hover:text-primary sm:block" aria-hidden />
                </div>
                <span className="text-2xl font-semibold tracking-tight tabular-nums sm:text-[2rem]">{count.format(data[key])}</span>
              </Link>
            ))}
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[1.2fr_1fr]">
            <Traffic stats={data} />
            <Recent items={data.recentInquiries} />
          </div>
        </>
      )}
      <SearchEnginePush />
    </ManagerPage>
  );
}
