'use client';

import { useState } from 'react';
import { Download, ExternalLink, Link2, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EditorDialog, writeContent } from '@/components/admin/ContentUI';
import { Field, Panel } from '@/components/admin/ManagerUI';

export function DatabaseExport() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');

  async function download() {
    const response = await fetch('/api/manager/database/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      throw new Error(response.status === 403 ? '管理员密码不正确。' : data?.error || '无法导出数据库。');
    }
    const file = await response.blob();
    if (!file.size) throw new Error('备份文件为空，请检查数据库配置。');
    const link = document.createElement('a');
    const header = response.headers.get('Content-Disposition');
    link.href = URL.createObjectURL(file);
    link.download = header?.match(/filename="([^"]+)"/)?.[1] || `backup_${new Date().toISOString().slice(0, 10)}.sql`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
    toast.success('已开始下载数据库备份');
  }

  return (
    <Panel title="数据库备份" description="SQL 备份包含账户、客户询盘和网站配置等敏感数据。请妥善保管。">
      <Button type="button" variant="outline" onClick={() => setOpen(true)}><Download />导出数据库</Button>
      {open && (
        <EditorDialog title="导出数据库备份" description="请输入当前管理员的密码以确认下载。"
          confirm="确认导出" onClose={() => { setPassword(''); setOpen(false); }} onSave={download}>
          <Field label="管理员密码" htmlFor="export-password">
            <Input type="password" id="export-password" required autoComplete="current-password"
              value={password} onChange={event => setPassword(event.target.value)} />
          </Field>
        </EditorDialog>
      )}
    </Panel>
  );
}

export function ConversionTool({ domain, onComplete }: { domain?: string; onComplete: () => void }) {
  const [checking, setChecking] = useState(false);
  const [count, setCount] = useState<number>();
  const [open, setOpen] = useState(false);
  const endpoint = '/api/manager/convert-urls';

  async function inspect() {
    setChecking(true);
    try {
      const result = await writeContent<{ updatesFound: number }>(endpoint, { dryRun: true, customDomain: domain || '' });
      setCount(result.updatesFound);
    } catch {
      toast.error('地址检查失败，请重试。');
    } finally {
      setChecking(false);
    }
  }

  async function convert() {
    const result = await writeContent<{ updatesFound: number }>(endpoint, { dryRun: false, customDomain: domain || '' });
    toast.success(`已转换 ${result.updatesFound} 项配置`);
    setCount(undefined);
    onComplete();
  }

  return (
    <Panel title="转换图片地址" description="将已保存的网站配置中的代理地址批量换成 OSS 直连地址。请先确认文件可公开读取。"
      actions={
        <Button variant="ghost" asChild>
          <a href="/manager/settings/upload" target="_blank" rel="noopener noreferrer">
            上传诊断<ExternalLink aria-hidden />
          </a>
        </Button>
      }>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" disabled={checking} variant="outline" onClick={inspect}>
          <Search />{checking ? '正在检查…' : '检查地址'}
        </Button>
        <Button type="button" disabled={checking || count === 0} variant="outline" onClick={() => setOpen(true)}>
          <Link2 />批量转换
        </Button>
        {count !== undefined && <span role="status" className="text-sm text-muted-foreground">有 {count} 项配置可以转换</span>}
      </div>
      {open && (
        <EditorDialog title="转换为直连地址？" description="这将立即改写数据库中已保存的地址，操作无法撤销。建议先导出备份。"
          confirm="确认转换" onClose={() => setOpen(false)} onSave={convert}>
          <p className="text-sm wrap-anywhere">目标域名为 {domain || '默认 OSS 域名'}。</p>
        </EditorDialog>
      )}
    </Panel>
  );
}
