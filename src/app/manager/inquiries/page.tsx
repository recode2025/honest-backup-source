'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import MailNotification from '@/components/admin/MailNotification';
import { CheckCheck, Copy, Download, Inbox, Mail, MailOpen, Paperclip, RefreshCw, Trash2, Undo2, X } from 'lucide-react';
import { toast } from 'sonner';
import { Results, SearchField, writeContent } from '@/components/admin/ContentUI';
import { ConfirmDelete, ManagerPage, Panel, Pagination, managerRequest, useManagerData } from '@/components/admin/ManagerUI';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { managerAttachment } from '@/lib/attachment-paths';

const statuses = {
  unread: { label: '未读', icon: Mail },
  read: { label: '已读', icon: MailOpen },
  replied: { label: '已回复', icon: CheckCheck },
};
const filters = { all: { label: '全部', icon: Inbox }, ...statuses };
type Status = keyof typeof statuses;
type Filter = keyof typeof filters;

type Inquiry = {
  id: number;
  name: string;
  email?: string;
  wechat?: string;
  company?: string;
  message: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  drawingUrl?: string;
  drawingName?: string;
};
type Drawing = { url: string; name?: string };
const pageSize = 10;

function drawings({ drawingUrl, drawingName }: Inquiry): Drawing[] {
  if (!drawingUrl) return [];
  let files: unknown = [{ url: drawingUrl, name: drawingName }];
  if (drawingUrl.startsWith('[')) {
    try {
      files = JSON.parse(drawingUrl);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(files)) return [];
  return files.flatMap(file => {
    const url = managerAttachment(file?.url);
    return url ? [{ url, name: typeof file.name === 'string' ? file.name : undefined }] : [];
  });
}

function csvCell(value?: string | number) {
  const text = String(value ?? '').replace(/\r\n?|\n/g, '\r\n');
  // Quoting protects the column boundary. Prefix formulas separately for spreadsheet readers.
  const formula = /^[\s\u200b-\u200f\u202a-\u202e\u2060-\u206f]*[=+\-@]/u.test(text.normalize('NFKC'))
    || /^[\t\r\n]/.test(text);
  return '"' + (formula ? "'" : '') + text.replace(/"/g, '""') + '"';
}

function exportCsv(items: Inquiry[], filter: Filter) {
  const header = ['编号', '收到时间', '状态', '联系人', '公司', '邮箱', '微信', '询盘内容', '附件名称', '附件链接'];
  const rows = items.map(item => {
    const files = drawings(item);
    return [
      item.id, new Date(item.createdAt).toLocaleString('zh-CN', { hour12: false }),
      statuses[item.status]?.label ?? item.status, item.name, item.company, item.email, item.wechat, item.message,
      files.map((file, index) => file.name || '图纸 ' + (index + 1)).join('\n'),
      files.map(file => file.url).join('\n'),
    ];
  });
  const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = ['询盘', filters[filter].label, new Date().toLocaleDateString('sv-SE')].join('-') + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CopyContact({ label, value }: { label: string; value: string }) {
  const text = useRef<HTMLSpanElement>(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(label + '已复制');
    } catch {
      if (text.current) {
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(text.current);
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      toast.info('浏览器未允许自动复制，请手动复制' + label);
    }
  }
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      <span className="min-w-0 select-all" ref={text}>{value}</span>
      <Button type="button" variant="ghost" size="icon" title={'复制' + label} aria-label={'复制' + label} onClick={copy}>
        <Copy />
      </Button>
    </div>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon } = statuses[status] ?? statuses.read;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
      status === 'unread' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
      <Icon className="size-3.5" aria-hidden />{label}
    </span>
  );
}

function Attachments({ item }: { item: Inquiry }) {
  const files = drawings(item);
  if (!files.length) return null;
  return (
    <ul className="flex flex-wrap gap-x-5">
      {files.map(({ url, name }, index) => (
        <li key={index} className="min-w-0">
          <a href={url} target="_blank" rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm text-primary hover:underline">
            <Paperclip className="size-4 shrink-0" aria-hidden />{name || '图纸 ' + (index + 1)}
          </a>
        </li>
      ))}
    </ul>
  );
}

function changeStatus(item: Inquiry, status: Status) {
  return writeContent('/api/inquiries/' + item.id, { status, expectedUpdatedAt: item.updatedAt }, 'PUT');
}

function InquiryDetails({ item, close, refresh, loading }: {
  item: Inquiry; close: () => void; refresh: () => void; loading: boolean;
}) {
  const opened = useRef(false);
  const [pending, setPending] = useState(item.status === 'unread');
  const busy = pending || loading;

  // Run once per opening. Restoring unread inside this dialog must leave it unread.
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (item.status !== 'unread') return;
    changeStatus(item, 'read')
      .catch(error => toast.error(error instanceof Error ? error.message : '未能标为已读'))
      .finally(() => { refresh(); setPending(false); });
  }, [item, refresh]);

  async function mark(status: Status) {
    if (busy) return;
    setPending(true);
    try {
      await changeStatus(item, status);
      toast.success('已标记为「' + statuses[status].label + '」');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '状态更新失败，请重试');
    } finally {
      refresh();
      setPending(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open) close(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="pr-7 text-left">询盘详情</DialogTitle>
          <DialogDescription className="flex flex-wrap items-center gap-2 text-left">
            <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString('zh-CN')}</time>
            <StatusBadge status={item.status} />
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" role="group" aria-label="跟进状态" aria-busy={busy}>
          {item.status === 'replied'
            ? <Button variant="outline" disabled={busy} onClick={() => mark('read')}><Undo2 />撤销回复标记</Button>
            : <Button variant="outline" disabled={busy} onClick={() => mark('replied')}><CheckCheck />标记已回复</Button>}
          {item.status === 'unread'
            ? <Button variant="outline" disabled={busy} onClick={() => mark('read')}><MailOpen />标记已读</Button>
            : <Button variant="outline" disabled={busy} onClick={() => mark('unread')}><Mail />恢复未读</Button>}
        </div>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm">
          <dt className="text-muted-foreground">联系人</dt><dd>{item.name}</dd>
          {item.company && <><dt className="text-muted-foreground">公司</dt><dd>{item.company}</dd></>}
          {item.email && <><dt className="text-muted-foreground">邮箱</dt><dd><CopyContact label="邮箱" value={item.email} /></dd></>}
          {item.wechat && <><dt className="text-muted-foreground">微信</dt><dd><CopyContact label="微信" value={item.wechat} /></dd></>}
        </dl>
        <p className="rounded-xl bg-muted p-4 text-[0.9375rem] leading-relaxed whitespace-pre-wrap">{item.message}</p>
        <Attachments item={item} />
        <MailNotification inquiryId={item.id} />
        <DialogFooter>
          <Button variant="outline" onClick={close}><X />关闭</Button>
          {item.email && (
            <Button asChild><a href={'mailto:' + encodeURIComponent(item.email).replace('%40', '@')}><Mail />邮件回复</a></Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function InquiriesManagement() {
  const { loading, error, data, refresh } = useManagerData<{ data: Inquiry[] }>('/api/inquiries');
  const params = useSearchParams();
  const [selected, setSelected] = useState<number | null>(() => Number(params.get('id')) || null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [page, setPage] = useState(1);
  const items = data?.data ?? [];
  const current = items.find(item => item.id === selected);
  const term = query.trim().toLowerCase();
  const filtered = items.filter(item => (filter === 'all' || item.status === filter) &&
    [item.name, item.company, item.email, item.wechat, item.message].some(value => value?.toLowerCase().includes(term)));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  function close() {
    setSelected(null);
    if (params.has('id')) window.history.replaceState(null, '', '/manager/inquiries');
  }
  async function remove(id: number) {
    await managerRequest('/api/inquiries/' + id, { method: 'DELETE' });
    toast.success('询盘已删除');
    refresh();
  }

  return (
    <ManagerPage title="询盘管理" actions={
      <>
        <Button asChild variant="outline"><Link href="/manager/settings?section=email"><Mail />邮件通知</Link></Button>
        <Button variant="outline" disabled={loading} onClick={refresh}><RefreshCw />刷新</Button>
        <Button disabled={loading || !filtered.length} onClick={() => exportCsv(filtered, filter)}
          title={'导出当前筛选的 ' + filtered.length + ' 条询盘'}>
          <Download />导出 CSV（{filtered.length}）
        </Button>
      </>
    }>
      <Panel className="p-0 md:p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4 sm:px-5">
          <SearchField label="搜索询盘" value={query} onChange={value => { setQuery(value); setPage(1); }} />
          <div className="grid w-full grid-cols-2 rounded-xl bg-muted p-1 min-[26rem]:grid-cols-4 sm:w-auto" role="group" aria-label="询盘状态">
            {(Object.keys(filters) as Filter[]).map(key => {
              const active = key === filter;
              const { label, icon: Icon } = filters[key];
              return (
                <Button key={key} variant="ghost" className={cn('gap-1.5 rounded-lg has-[>svg]:px-1.5 sm:has-[>svg]:px-3',
                  active && 'bg-card font-semibold shadow-xs hover:bg-card')}
                  aria-pressed={active} onClick={() => { setFilter(key); setPage(1); }}><Icon />{label}</Button>
              );
            })}
          </div>
        </div>
        <Results loading={loading && !data} error={error} refresh={refresh}
          empty={!filtered.length ? (term ? '没有匹配的询盘' : filter === 'all' ? '暂无询盘' : '暂无' + filters[filter].label + '询盘') : undefined}>
          <ul className="divide-y">
            {visible.map(item => (
              <li key={item.id} className="flex min-w-0 gap-1 px-3 py-3 sm:gap-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <button className="group grid w-full grid-cols-1 gap-1.5 rounded-lg py-1 text-left text-sm" onClick={() => setSelected(item.id)}>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-semibold group-hover:text-primary">{item.name}</span>
                      <StatusBadge status={item.status} />
                      <time dateTime={item.createdAt} className="text-[0.8125rem] text-muted-foreground sm:ml-auto">
                        {new Date(item.createdAt).toLocaleString('zh-CN')}
                      </time>
                    </span>
                    <span className="text-[0.8125rem] text-muted-foreground">{[item.company, item.email, item.wechat].filter(Boolean).join(' · ')}</span>
                    <span className="line-clamp-2 leading-relaxed">{item.message}</span>
                  </button>
                  <Attachments item={item} />
                </div>
                <ConfirmDelete title="删除询盘？" description={'删除来自「' + item.name + '」的询盘后无法恢复。'}
                  onConfirm={() => remove(item.id)}>
                  <Button variant="ghost" size="icon" aria-label={'删除 ' + item.name + ' 的询盘'} title="删除"
                    className="text-muted-foreground hover:text-destructive"><Trash2 /></Button>
                </ConfirmDelete>
              </li>
            ))}
          </ul>
          <Pagination page={currentPage} pageSize={pageSize} total={filtered.length} onChange={setPage} />
        </Results>
      </Panel>
      {current && <InquiryDetails key={current.id} item={current} close={close} refresh={refresh} loading={loading} />}
    </ManagerPage>
  );
}
