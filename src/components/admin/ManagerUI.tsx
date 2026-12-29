'use client';

import { useCallback, useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Inbox, LoaderCircle, RefreshCw, TriangleAlert } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type Container = { children: ReactNode; className?: string };
type Heading = { title: ReactNode; actions?: ReactNode; description?: ReactNode };

export function ManagerPage({ title, actions, description, children, className }: Container & Heading) {
  return (
    <div className={cn('mx-auto grid w-full max-w-7xl min-w-0 grid-cols-1 gap-5 sm:gap-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight sm:text-[2rem]">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function Panel({ title, actions, description, className, children }: Container & Partial<Heading>) {
  return (
    <section className={cn('min-w-0 rounded-[1.25rem] border border-border bg-card p-5 shadow-xs md:p-6', className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            {title && <h2 className="text-lg font-semibold tracking-tight">{title}</h2>}
            {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, hint, htmlFor, children, className }: Container & {
  label: ReactNode; hint?: ReactNode; htmlFor?: string;
}) {
  return (
    <div className={cn('grid min-w-0 grid-cols-1 content-start gap-2', className)}>
      {htmlFor
        ? <label className="text-sm font-medium" htmlFor={htmlFor}>{label}</label>
        : <span className="text-sm font-medium">{label}</span>}
      {children}
      {hint && <div className="text-[0.8125rem] leading-relaxed text-muted-foreground">{hint}</div>}
    </div>
  );
}

export function EmptyState({ title, description, action, className }: Omit<Heading, 'actions'> & {
  action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2 px-4 py-10 text-center', className)}>
      <Inbox className="mb-1 size-7 text-muted-foreground" aria-hidden />
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Pagination({ page, pageSize, total, onChange }: {
  page: number; pageSize: number; total: number; onChange: (page: number) => void;
}) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <nav aria-label="分页" className="flex flex-wrap items-center justify-between gap-2 border-t p-3 text-sm text-muted-foreground sm:px-5">
      <span>共 {total} 条</span>
      <div className="flex items-center gap-2">
        <Button type="button" size="icon" variant="ghost" aria-label="上一页" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          <ChevronLeft />
        </Button>
        <span aria-live="polite" className="tabular-nums">{page} / {pages}</span>
        <Button type="button" size="icon" variant="ghost" aria-label="下一页" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}

export function TableWrap({ children, className }: Container) {
  return <div className={cn('manager-table min-w-0 overflow-x-auto rounded-t-[inherit]', className)}>{children}</div>;
}

export function LoadingState() {
  return (
    <div role="status" className="flex items-center justify-center gap-2 px-3 py-12 text-sm text-muted-foreground">
      <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />正在加载…
    </div>
  );
}

export function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-center gap-3 p-5 text-sm">
      <TriangleAlert className="size-5 text-destructive" aria-hidden />
      {message}
      <Button type="button" variant="outline" onClick={retry}><RefreshCw />重试</Button>
    </div>
  );
}

export function ConfirmDelete({ title = '确认删除？', description, onConfirm, children }: {
  title?: ReactNode; description: ReactNode; onConfirm: () => Promise<void> | void; children: ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  async function confirm() {
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '删除失败，请重试');
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog open={open} onOpenChange={(value) => { if (!pending) setOpen(value); }}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>取消</Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={confirm}>{pending ? '正在删除…' : '删除'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export async function managerRequest<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init).catch(() => {
    throw new Error('网络连接失败，请检查网络后重试');
  });
  const result = await response.json().catch(() => {
    throw new Error('服务暂不可用，请稍后重试');
  });
  if (!response.ok || result?.success === false) {
    if (response.status === 401) throw new Error('登录已过期，请重新登录');
    const detail = result?.message || result?.error;
    throw new Error(typeof detail === 'string' && /[\u4e00-\u9fff]/.test(detail)
      ? detail : '请求失败，请稍后重试');
  }
  return result;
}

// Restart the request on URL changes, manual refreshes, or when returning to a polling tab.
export function useManagerData<T>(url: string, pollMs?: number) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ url: string; revision: number; data?: T; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;
    let pending = false;
    async function load() {
      if (pending) return;
      clearTimeout(timer);
      pending = true;
      try {
        const data = await managerRequest<T>(url, { signal, cache: 'no-store' });
        if (!signal.aborted) setResult({ url, revision, data });
      } catch (error) {
        if (!signal.aborted) setResult({ url, revision, error: error instanceof Error ? error.message : '加载失败' });
      } finally {
        pending = false;
        if (!signal.aborted && pollMs && !document.hidden) timer = setTimeout(load, pollMs);
      }
    }
    function onVisibility() {
      if (document.hidden) clearTimeout(timer);
      else void load();
    }
    void load();
    if (pollMs) document.addEventListener('visibilitychange', onVisibility);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [url, revision, pollMs]);
  const current = result?.url === url ? result : undefined;
  const refresh = useCallback(() => setRevision(n => n + 1), []);
  return {
    data: current?.data,
    error: current?.error,
    loading: current?.revision !== revision,
    refresh,
  };
}
