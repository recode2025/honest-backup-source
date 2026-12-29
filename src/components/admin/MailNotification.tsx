'use client';

import Link from 'next/link';
import { useState } from 'react';
import { MailCheck, MailMinus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { EditorDialog, Results, writeContent } from './ContentUI';
import { useManagerData } from './ManagerUI';
import { Button } from '@/components/ui/button';
import type { MailStatus } from '@/lib/mail-settings';

export default function MailNotification({ inquiryId, dirty = false }: { inquiryId?: number; dirty?: boolean }) {
  const { data, loading, error, refresh } = useManagerData<MailStatus>(
    '/api/manager/mail' + (inquiryId ? '?inquiryId=' + inquiryId : '')
  );
  const [confirming, setConfirming] = useState(false);
  const Icon = data?.ready ? MailCheck : MailMinus;
  const label = inquiryId ? '补发通知' : '发送测试邮件';
  const title = data?.ready ? '邮件通知已启用' : data?.enabled ? '邮件通知待配置' : '邮件通知已暂停';

  async function send() {
    if (!data?.ready || dirty) throw new Error('请先保存邮件设置');
    await writeContent('/api/manager/mail', {
      action: inquiryId ? 'resend' : 'test', inquiryId, expectedRecipient: data.recipient,
    });
    toast.success('发信服务器已接收邮件，请检查收件箱或垃圾邮件。');
  }

  return (
    <section aria-label="邮件通知状态" className={inquiryId
      ? 'min-w-0 border-t pt-4' : 'min-w-0 rounded-[1.25rem] border bg-card p-5 shadow-xs md:p-6'}>
      <Results loading={loading} error={error} refresh={refresh}>
        {data && <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid min-w-0 gap-1.5">
              <h2 className={'flex items-center gap-2 font-semibold ' + (inquiryId ? 'text-sm' : 'text-lg')}>
                <Icon className={'size-5 shrink-0 ' + (data.ready ? 'text-primary' : 'text-muted-foreground')} aria-hidden />
                {title}
              </h2>
              <p className="text-sm wrap-anywhere">
                {data.recipient ? <>
                  <span className="text-muted-foreground">{dirty ? '已保存的收件邮箱' : '收件邮箱'}　</span>
                  <bdi>{data.recipient}</bdi>
                  {data.source === 'contact' && '（使用联系邮箱）'}
                  {data.source === 'environment' && '（由环境变量指定）'}
                </> : '未设置收件邮箱'}
              </p>
            </div>
            {inquiryId && !data.ready ?
              <Button asChild size="sm" variant="outline"><Link href="/manager/settings?section=email">配置邮件</Link></Button>
              : <Button type="button" size={inquiryId ? 'sm' : 'default'} variant="outline"
                disabled={!data.ready || dirty} onClick={() => setConfirming(true)}><Send />{label}</Button>}
          </div>
          <div aria-live="polite" className="mt-2 grid gap-1 text-sm leading-relaxed text-muted-foreground">
            {!inquiryId && (dirty ? <p>保存后生效。请保存设置后再测试。</p> : <>
              {data.external && <p>当前使用服务器环境变量提供的 SMTP 配置，优先于下方的发信服务设置。</p>}
              {data.enabled && data.missing.length > 0 && <p>请补全或检查{data.missing.join('、')}。</p>}
              <p>{data.ready
                ? '新询盘会自动发送到此邮箱。通知包含顾客留言和联系方式，图纸需登录后台查看。'
                : '顾客仍可提交咨询，所有记录会保存在询盘管理中。'}</p>
            </>)}
            {data.last && <p className={data.last.accepted ? '' : 'text-destructive'}>
              {inquiryId ? '上次通知' : '上次测试'}　{new Date(data.last.at).toLocaleString('zh-CN', { hour12: false })}　
              {data.last.accepted ? '发信服务器已接收' : '发送失败'}
            </p>}
            {inquiryId && !data.last && <p>此询盘暂无邮件发送记录。</p>}
          </div>
          {confirming && (
            <EditorDialog title={label} confirm="确认发送"
              description={inquiryId ? '将发送这条询盘的联系方式、留言及后台查看链接。' : '仅发送一封测试邮件，不含顾客信息。'}
              onClose={() => { setConfirming(false); refresh(); }} onSave={send}>
              <p className="rounded-xl bg-muted p-4 text-sm wrap-anywhere">收件邮箱　<bdi>{data.recipient}</bdi></p>
            </EditorDialog>
          )}
        </>}
      </Results>
    </section>
  );
}
