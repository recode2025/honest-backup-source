'use client';

import { useState, type FormEvent } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Results, writeContent } from '@/components/admin/ContentUI';
import { ManagerPage, Panel, Field, Pagination, TableWrap, useManagerData } from '@/components/admin/ManagerUI';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

type Log = {
  id: number; action: string; operator: string; ip?: string; method?: string; status?: number; createdAt: string;
};
const pageSize = 20;

function ClearLogs({ onCleared }: { onCleared: () => void }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');

  async function clear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const password = new FormData(event.currentTarget).get('password');
    setPending(true);
    setFailure('');
    try {
      await writeContent('/api/logs', { password }, 'DELETE');
      setOpen(false);
      toast.success('日志已清空');
      onCleared();
    } catch (error) {
      setFailure(error instanceof Error ? error.message : '清空失败，请重试');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={value => { if (!pending) { setOpen(value); setFailure(''); } }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive"><Trash2 />清空日志</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>清空所有操作日志？</DialogTitle>
          <DialogDescription>全部历史记录将被永久删除，无法恢复。输入管理员密码以确认。</DialogDescription>
        </DialogHeader>
        <form className="grid gap-5" onSubmit={clear}>
          <Field label="管理员密码" htmlFor="password">
            <Input required id="password" name="password" type="password" autoComplete="current-password" />
          </Field>
          {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>取消</Button>
            <Button type="submit" variant="destructive" disabled={pending}>{pending ? '正在清空…' : '永久清空'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function LogsPage() {
  const [page, setPage] = useState(1);
  const { loading, error, data, refresh } = useManagerData<{ data: Log[]; total: number }>(
    '/api/logs?current=' + page + '&pageSize=' + pageSize);
  const logs = data?.data || [];

  return (
    <ManagerPage title="操作日志" actions={
      <>
        <Button variant="outline" disabled={loading} onClick={refresh}><RefreshCw />刷新</Button>
        <ClearLogs onCleared={() => { setPage(1); refresh(); }} />
      </>
    }>
      <Panel className="p-0 md:p-0">
        <Results loading={loading} error={error} refresh={refresh} empty={!logs.length ? '暂无操作日志' : undefined}>
          <TableWrap>
            <table>
              <thead>
                <tr>
                  <th>编号</th><th>操作</th><th>操作人</th><th>IP 地址</th><th>方法</th><th>状态码</th><th>时间</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => (
                  <tr key={log.id}>
                    <td className="tabular-nums text-muted-foreground">{log.id}</td>
                    <td className="min-w-36 font-medium">{log.action}</td>
                    <td className="min-w-24">{log.operator}</td>
                    <td className="whitespace-nowrap text-muted-foreground">{log.ip || '—'}</td>
                    <td className="font-mono text-[0.8125rem] whitespace-nowrap">{log.method || '—'}</td>
                    <td className="whitespace-nowrap tabular-nums">
                      {log.status ? (
                        <span className={log.status >= 400 ? 'font-medium text-destructive' : ''}>
                          {log.status >= 400 && '失败 · '}{log.status}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground"><time dateTime={log.createdAt}>{new Date(log.createdAt).toLocaleString('zh-CN')}</time></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        </Results>
        {data && <Pagination page={page} pageSize={pageSize} total={data.total} onChange={setPage} />}
      </Panel>
    </ManagerPage>
  );
}
