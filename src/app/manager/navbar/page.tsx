'use client';

import { useState } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { EditorDialog, ItemActions, OrderControls, Results, writeContent } from '@/components/admin/ContentUI';
import { Field, ManagerPage, Panel, useManagerData } from '@/components/admin/ManagerUI';
import MultiLangInput, { displayText, hasTranslation, type Language, LanguagePicker, translations } from '@/components/admin/MultiLangInput';
import DynamicIcon, { navIcons, resolveNavIcon } from '@/components/DynamicIcon';
import { defaultPages, destinationKey } from '@/lib/navigation';
import zh from '../../../../messages/zh.json';
import en from '../../../../messages/en.json';
import ja from '../../../../messages/ja.json';

type MenuItem = {
  id: string;
  label: unknown;
  href: string;
  icon?: string | null;
  order: number;
};

// Mirror the public layout. No database write occurs until the first explicit edit.
const defaults: MenuItem[] = defaultPages.map((id, index) => ({
  id,
  label: { zh: zh.Navbar[id], en: en.Navbar[id], ja: ja.Navbar[id] },
  href: id === 'home' ? '/' : '/' + id,
  icon: null,
  order: index + 1,
}));

type MenuEntry = Omit<MenuItem, 'id' | 'order'>;

function MenuEditor({ item, items, onClose, onSave }: {
  item: MenuItem | null;
  items: MenuItem[];
  onClose: () => void;
  onSave: (entries: MenuEntry[]) => Promise<void>;
}) {
  const [language, setLanguage] = useState<Language>('zh');
  const [label, setLabel] = useState(translations(item?.label));
  const [href, setHref] = useState(item?.href || '');
  const [icon, setIcon] = useState(item?.icon ? resolveNavIcon(item.href, item.icon) : 'auto');
  const maxOrder = items.length + (item ? 0 : 1);
  const [order, setOrder] = useState(String(item ? items.findIndex(entry => entry.id === item.id) + 1 : maxOrder));
  const icons = Object.keys(navIcons);
  const autoIcon = resolveNavIcon(href.trim());
  const key = destinationKey(href);
  const duplicate = key && items.find(entry => entry.id !== item?.id && destinationKey(entry.href) === key);
  const duplicateMessage = duplicate ? `该链接已用于「${displayText(duplicate.label)}」，请修改链接或编辑已有菜单项。` : '';

  async function save() {
    const path = href.trim();
    if (!hasTranslation(label)) throw new Error('请至少填写一种语言的菜单名称。');
    if (duplicateMessage) throw new Error(duplicateMessage);
    if (!key) throw new Error('请填写以 / 开头的站内路径或完整的网址。');
    const next: MenuEntry[] = items.filter(entry => entry.id !== item?.id);
    next.splice(Number(order) - 1, 0, { label, href: path, icon: icon === 'auto' ? null : icon });
    await onSave(next);
    toast.success('已保存导航菜单');
  }

  return (
    <EditorDialog title={item ? '编辑菜单项' : '新建菜单项'} description="至少填写一种语言的菜单名称。路径、图标和排序适用于所有语言。"
      onSave={save} onClose={onClose}>
      <LanguagePicker value={language} onChange={setLanguage} />
      <MultiLangInput label="菜单名称" language={language} value={label} onChange={setLabel} />
      <Field label="链接路径" htmlFor="nav-path"
        hint={<span id="nav-path-hint" aria-live="polite" className={duplicate ? 'text-destructive' : undefined}>
          {duplicateMessage || '站内链接填写路径，例如 /products。外部链接请包含 https://。'}
        </span>}>
        <Input id="nav-path" required placeholder="/products" aria-describedby="nav-path-hint"
          aria-invalid={!!duplicate} value={href} onChange={event => setHref(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="图标" htmlFor="nav-icon" hint="根据链接自动匹配，也可以手动选择。">
          <Select value={icon} onValueChange={setIcon}>
            <SelectTrigger id="nav-icon" className="w-full">
              <SelectValue>
                <span className="flex items-center gap-2">
                  <DynamicIcon icon={icon === 'auto' ? autoIcon : icon} className="size-4" />
                  {icon === 'auto' ? '自动匹配' : icon}
                </span>
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">
                <span className="flex items-center gap-2"><DynamicIcon icon={autoIcon} className="size-4" />自动匹配</span>
              </SelectItem>
              {icons.map(key => (
                <SelectItem key={key} value={key}>
                  <span className="flex items-center gap-2"><DynamicIcon icon={key} className="size-4" />{key}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="显示位置" htmlFor="nav-order" hint={`输入 1 至 ${maxOrder}，1 为首项。`}>
          <Input id="nav-order" required type="number" min={1} max={maxOrder} step={1} value={order} onChange={event => setOrder(event.target.value)} />
        </Field>
      </div>
    </EditorDialog>
  );
}

export default function NavbarSettings() {
  const { data, loading, error, refresh } = useManagerData<MenuItem[]>('/api/navbar');
  const [editing, setEditing] = useState<MenuItem | null>();
  const [saved, setSaved] = useState<MenuItem[]>();
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [dragging, setDragging] = useState<number>();
  const [target, setTarget] = useState<number>();
  const configured = saved ?? data;
  const items = configured?.length ? configured : defaults;
  const disabled = !configured || loading || saving || !!error;

  async function persist(entries: MenuEntry[]) {
    setSaving(true);
    try {
      const payload = entries.map(({ label, href, icon }, index) => ({
        label, href, icon: icon || null, order: index + 1,
      }));
      setSaved(await writeContent<MenuItem[]>('/api/navbar', payload));
    } finally {
      setSaving(false);
    }
  }

  async function move(from: number, to: number) {
    if (disabled || from === to || !items[from] || !items[to]) return;
    const next = items.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    try {
      await persist(next);
      toast.success(`已将「${displayText(items[from].label)}」移至第 ${to + 1} 项`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '排序未保存，请重试。');
    }
  }

  return (
    <ManagerPage title="导航管理" actions={
      <>
        <Button variant="outline" disabled={disabled || !configured?.length} onClick={() => setResetting(true)}>
          <RotateCcw />恢复默认
        </Button>
        <Button disabled={disabled} onClick={() => setEditing(null)}><Plus />新建菜单项</Button>
      </>
    }>
      <Panel title="网站导航" description={configured?.length === 0
        ? '正在使用默认导航。可以直接编辑这五项，新增菜单时会保留它们。'
        : '拖动菜单项或使用上下箭头调整顺序，更改立即生效。'}>
        <Results loading={loading} error={error} refresh={refresh}>
          <ol className="divide-y border-t" aria-busy={saving}>
            {items.map((item, index) => {
              const label = displayText(item.label);
              return (
                <li key={item.id} draggable={!disabled} data-target={target === index}
                  onDragStart={event => {
                    event.dataTransfer.setData('text/plain', item.id);
                    event.dataTransfer.effectAllowed = 'move';
                    setDragging(index);
                  }}
                  onDragOver={event => { if (dragging != null) { event.preventDefault(); setTarget(index); } }}
                  onDragEnd={() => { setDragging(undefined); setTarget(undefined); }}
                  onDrop={event => {
                    if (dragging == null) return;
                    event.preventDefault();
                    void move(dragging, index);
                    setDragging(undefined);
                    setTarget(undefined);
                  }}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 data-[target=true]:bg-muted md:cursor-grab md:active:cursor-grabbing">
                  <div className="flex min-w-0 basis-full items-center gap-3 md:flex-1">
                    <span aria-label={`排序 ${index + 1}`} className="grid min-w-9 place-items-center rounded-lg bg-muted p-2 text-sm font-medium tabular-nums">
                      {index + 1}
                    </span>
                    <DynamicIcon icon={resolveNavIcon(item.href, item.icon)} className="size-5 shrink-0" />
                    <div className="min-w-0 flex-1 wrap-anywhere">
                      <p className="font-medium">{label}</p>
                      <p className="text-sm text-muted-foreground">{item.href}</p>
                    </div>
                  </div>
                  <OrderControls name={label} index={index} count={items.length} move={to => move(index, to)} disabled={disabled} />
                  <ItemActions name={label} disabled={disabled} edit={() => setEditing(item)} remove={async () => {
                    if (items.length === 1) throw new Error('请先添加其他菜单项，或选择恢复默认导航。');
                    await persist(items.filter(other => other.id !== item.id));
                  }} />
                </li>
              );
            })}
          </ol>
        </Results>
      </Panel>
      {editing !== undefined && <MenuEditor item={editing} items={items} onClose={() => setEditing(undefined)} onSave={persist} />}
      {resetting && (
        <EditorDialog title="恢复默认导航？" description="当前菜单项、自定义图标和排序将被移除，此操作无法撤销。"
          confirm="恢复默认" onClose={() => setResetting(false)}
          onSave={async () => { await persist([]); toast.success('已恢复默认导航'); }}>
          <ul className="divide-y">
            {defaults.map(entry => (
              <li key={entry.id} className="flex items-center gap-3 py-2 text-sm">
                <DynamicIcon icon={resolveNavIcon(entry.href)} className="size-4" />{displayText(entry.label)}
              </li>
            ))}
          </ul>
        </EditorDialog>
      )}
    </ManagerPage>
  );
}
