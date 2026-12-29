'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { ArrowDown, ArrowUp, GripVertical, ImageOff, Pencil, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getOptimizedOssUrl } from '@/utils/image';
import { useOssConfig } from '@/contexts/OssConfigContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmDelete, Field, LoadingState, LoadError, EmptyState, managerRequest } from './ManagerUI';

export interface Category {
  id: number;
  name: unknown;
  slug: string;
  parentId: number | null;
  description: unknown;
  _count: { products: number; children: number };
}

export function writeContent<T = unknown>(url: string, body: unknown, method = 'POST') {
  return managerRequest<T>(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export function useUploadTracker() {
  const [active, setActive] = useState(0);
  function trackUpload(started: boolean) {
    setActive(count => count + (started ? 1 : -1));
  }
  return { uploading: active > 0, trackUpload };
}

export function EditorDialog({ title, description, confirm = '保存', wide, onSave, onClose, children }: {
  title: string;
  description: string;
  confirm?: string;
  wide?: boolean;
  onSave: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const opener = useRef<HTMLElement | null>(null);
  async function save() {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await onSave();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '保存失败，请稍后重试。');
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} onInteractOutside={event => event.preventDefault()}
        onOpenAutoFocus={() => {
          if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
        }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          if (opener.current?.isConnected) opener.current.focus();
        }}
        className={cn('max-h-[92dvh] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-xl', wide && 'sm:max-w-4xl')}>
        <DialogHeader className="px-5 pt-5 pb-3 text-left sm:px-6">
          <DialogTitle className="pr-8">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form className="flex min-h-0 min-w-0 flex-col" onSubmit={event => { event.preventDefault(); void save(); }}>
          <fieldset disabled={saving} className="grid min-h-0 min-w-0 grid-cols-1 gap-4 overflow-y-auto overscroll-contain px-5 py-3 sm:px-6">
            {children}
          </fieldset>
          <div className="border-t px-5 py-4 sm:px-6">
            {error && <p role="alert" className="mb-3 text-sm text-destructive">{error}</p>}
            <DialogFooter className="flex-row justify-end">
              <Button type="button" variant="outline" disabled={saving} onClick={onClose}>取消</Button>
              <Button type="submit" disabled={saving}>{saving ? '处理中…' : confirm}</Button>
            </DialogFooter>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function Choice({ label, value, onChange, options, disabled, hint }: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  hint?: string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <Select value={value} disabled={disabled} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full min-w-0"><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function SearchField({ label, value, onChange }: {
  label: string;
  value: string;
  onChange: (text: string) => void;
}) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input type="search" placeholder={label} aria-label={label} className="pl-9"
        value={value} onChange={event => onChange(event.target.value)} />
    </div>
  );
}

export function Results({ loading, error, refresh, empty, children }: {
  loading: boolean;
  error?: string;
  refresh: () => void;
  empty?: string;
  children: ReactNode;
}) {
  if (loading) return <LoadingState />;
  if (error) return <LoadError message={error} retry={refresh} />;
  if (empty) return <EmptyState title={empty} />;
  return children;
}

export function Thumbnail({ src, name }: { src?: string | null; name: string }) {
  const { accessMode, customDomain } = useOssConfig();
  const [failed, setFailed] = useState('');
  const url = getOptimizedOssUrl(src, { width: 112, height: 112, quality: 80 }, accessMode === 'direct', customDomain);
  if (!url || failed === url) {
    return <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><ImageOff className="size-5" aria-label="无图片" /></span>;
  }
  return (
    <a href={src || url} target="_blank" rel="noopener noreferrer" aria-label={`查看原图 · ${name}`} className="shrink-0 rounded-xl">
      <Image unoptimized src={url} onError={() => setFailed(url)} width={48} height={48}
        alt="" className="size-12 rounded-xl border bg-muted object-cover" />
    </a>
  );
}

export function ItemActions({ name, edit, remove, disabled }: {
  name: string;
  edit: () => void;
  remove: () => Promise<void>;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-0.5">
      <Button type="button" variant="ghost" size="icon" aria-label={`编辑 · ${name}`} title="编辑" disabled={disabled} onClick={edit}>
        <Pencil />
      </Button>
      <ConfirmDelete title="确认删除？" description={`删除「${name}」后将无法恢复。`}
        onConfirm={async () => { await remove(); toast.success('已删除'); }}>
        <Button type="button" variant="ghost" size="icon" className="text-destructive hover:text-destructive"
          disabled={disabled} aria-label={`删除 · ${name}`} title="删除">
          <Trash2 />
        </Button>
      </ConfirmDelete>
    </div>
  );
}

// The arrows remain usable on touch displays and with a keyboard.
export function OrderControls({ name, index, count, move, disabled }: {
  name: string;
  index: number;
  count: number;
  move: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-0.5 text-muted-foreground">
      <GripVertical className="mr-1 hidden size-4 md:block" aria-hidden />
      <Button type="button" variant="ghost" size="icon" disabled={disabled || index === 0}
        aria-label={`上移 · ${name}`} title="上移" onClick={() => move(index - 1)}><ArrowUp /></Button>
      <Button type="button" variant="ghost" size="icon" disabled={disabled || index === count - 1}
        aria-label={`下移 · ${name}`} title="下移" onClick={() => move(index + 1)}><ArrowDown /></Button>
    </div>
  );
}
