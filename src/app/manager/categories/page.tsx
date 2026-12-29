'use client';

import { useState, type DragEvent } from 'react';
import { ChevronRight, Folder, FolderOpen, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, ManagerPage, Panel, managerRequest, useManagerData } from '@/components/admin/ManagerUI';
import { type Category, Choice, EditorDialog, ItemActions, OrderControls, Results, writeContent } from '@/components/admin/ContentUI';
import MultiLangInput, { displayText, hasTranslation, type Language, LanguagePicker, translations } from '@/components/admin/MultiLangInput';

function CategoryEditor({ item, categories, onClose, refresh }: {
  item: Category | null;
  categories: Category[];
  onClose: () => void;
  refresh: () => void;
}) {
  const [language, setLanguage] = useState<Language>('zh');
  const [name, setName] = useState(translations(item?.name));
  const [description, setDescription] = useState(translations(item?.description));
  const [slug, setSlug] = useState(item?.slug || '');
  const [parentId, setParentId] = useState(item?.parentId?.toString() || 'root');
  const options = categories.filter(cat => !cat.parentId && cat.id !== item?.id)
    .map(cat => ({ value: String(cat.id), label: displayText(cat.name) }));

  async function save() {
    if (!hasTranslation(name)) throw new Error('请至少填写一种语言的分类名称。');
    if (!slug.trim()) throw new Error('请输入网址标识。');
    if (categories.some(category => category.slug === slug.trim() && category.id !== item?.id)) {
      throw new Error('该网址标识已存在，请换一个。');
    }
    await writeContent(item ? `/api/categories/${item.id}` : '/api/categories', {
      name, description, slug: slug.trim(), parentId: parentId === 'root' ? null : Number(parentId),
    }, item ? 'PUT' : 'POST');
    toast.success('已保存分类');
    refresh();
  }
  return (
    <EditorDialog title={item ? '编辑分类' : '新建分类'} description="至少填写一种语言的分类名称，并设置唯一的网址标识。"
      onClose={onClose} onSave={save}>
      <LanguagePicker value={language} onChange={setLanguage} />
      <MultiLangInput label="分类名称" language={language} value={name} onChange={setName} />
      <Choice label="上级分类" value={parentId} onChange={setParentId} disabled={!!item?._count.children}
        hint={item?._count.children ? '已有子分类的项目只能作为一级分类。' : undefined}
        options={[{ value: 'root', label: '无，设为一级分类' }, ...options]} />
      <Field label="网址标识" htmlFor="category-slug">
        <Input id="category-slug" value={slug} required placeholder="machining-parts" onChange={event => setSlug(event.target.value)} />
      </Field>
      <MultiLangInput label="分类描述" language={language} value={description} onChange={setDescription} isTextArea />
    </EditorDialog>
  );
}

type Position = 'before' | 'inside' | 'after';

function dropPosition(event: DragEvent, row: Category): Position {
  const bounds = event.currentTarget.getBoundingClientRect();
  const fraction = (event.clientY - bounds.top) / bounds.height;
  if (!row.parentId && fraction > 0.3 && fraction < 0.7) return 'inside';
  return fraction < 0.5 ? 'before' : 'after';
}

export default function CategoryManagement() {
  const { data, loading, error, refresh } = useManagerData<{ data: Category[] }>('/api/categories');
  const [editing, setEditing] = useState<Category | null>();
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [dragging, setDragging] = useState<Category>();
  const [target, setTarget] = useState<{ id: number; position: Position }>();
  const [saving, setSaving] = useState(false);
  const categories = data?.data || [];
  const groups = new Map<number | null, Category[]>();
  for (const row of categories) {
    const parent = row.parentId ?? null;
    if (!groups.has(parent)) groups.set(parent, []);
    groups.get(parent)?.push(row);
  }

  async function move(item: Category, parentId: number | null, index: number) {
    if (saving) return;
    if (parentId !== null && (item.id === parentId || groups.has(item.id))) {
      toast.error('含子分类的项目必须保持在一级。');
      return;
    }
    const source = groups.get(item.parentId) || [];
    const remaining = source.filter(entry => entry.id !== item.id);
    const destination = parentId === item.parentId ? remaining : [...(groups.get(parentId) || [])];
    if (parentId === item.parentId && source[index]?.id === item.id) return;
    destination.splice(index, 0, item);
    const next = new Map(groups);
    next.set(item.parentId, remaining);
    next.set(parentId, destination);
    const updates = Array.from(next, ([parentId, rows]) =>
      rows.map(({ id }, sort) => ({ id, parentId, sort }))).flat();

    setSaving(true);
    try {
      await writeContent('/api/categories/reorder', { updates });
      if (parentId) setCollapsed(ids => ids.filter(id => id !== parentId));
      toast.success('已更新分类顺序');
      refresh();
    } catch {
      toast.error('排序未保存，请重试。');
    } finally {
      setSaving(false);
    }
  }

  function drop(event: DragEvent, row: Category) {
    if (!dragging || dragging.id === row.id) return;
    event.preventDefault();
    const position = dropPosition(event, row);
    const parent = position === 'inside' ? row.id : row.parentId;
    const siblings = (groups.get(parent) || []).filter(entry => entry.id !== dragging.id);
    const index = position === 'inside' ? siblings.length :
      siblings.findIndex(entry => entry.id === row.id) + (position === 'after' ? 1 : 0);
    void move(dragging, parent, index);
    setDragging(undefined);
    setTarget(undefined);
  }

  function renderGroup(parent: number | null) {
    const members = groups.get(parent) || [];
    return (
      <ul className={cn('border-t', parent && 'ml-4 border-l pl-3 sm:ml-8 sm:pl-5')}>
        {members.map((row, index) => {
          const name = displayText(row.name);
          const open = !collapsed.includes(row.id);
          const hasChildren = groups.has(row.id);
          const position = target?.id === row.id ? target.position : undefined;
          return (
            <li key={row.id} className="border-b last:border-b-0">
              <div draggable={!saving}
                onDragStart={event => {
                  event.dataTransfer.setData('text/plain', String(row.id));
                  event.dataTransfer.effectAllowed = 'move';
                  setDragging(row);
                }}
                onDragOver={event => {
                  if (!dragging || dragging.id === row.id) return;
                  event.preventDefault();
                  setTarget({ id: row.id, position: dropPosition(event, row) });
                }}
                onDrop={event => drop(event, row)}
                onDragEnd={() => { setDragging(undefined); setTarget(undefined); }}
                className={cn('flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 md:cursor-grab md:active:cursor-grabbing',
                  position === 'before' && 'border-t-2 border-primary',
                  position === 'after' && 'border-b-2 border-primary',
                  position === 'inside' && 'rounded-lg bg-muted outline-2 outline-primary')}>
                <div className="flex min-w-0 basis-full items-center gap-2 md:flex-1">
                  {hasChildren ? (
                    <Button variant="ghost" size="icon" aria-label={`${open ? '收起' : '展开'} · ${name}`}
                      aria-expanded={open} onClick={() => setCollapsed(open ? [...collapsed, row.id] : collapsed.filter(id => id !== row.id))}>
                      <ChevronRight className={cn('transition-transform', open && 'rotate-90')} />
                    </Button>
                  ) : <span className="hidden w-9 md:block" />}
                  {hasChildren && open ? <FolderOpen aria-hidden className="size-5 shrink-0 text-primary" /> : <Folder aria-hidden className="size-5 shrink-0 text-muted-foreground" />}
                  <div className="min-w-0 flex-1 wrap-anywhere">
                    <p className="font-medium">{name}</p>
                    <p className="text-sm text-muted-foreground">{row.slug}</p>
                  </div>
                  <span className="text-sm text-muted-foreground">{row._count.products} 件产品</span>
                </div>
                <OrderControls name={name} index={index} count={members.length} disabled={saving} move={to => move(row, parent, to)} />
                <ItemActions name={name} disabled={saving} edit={() => setEditing(row)}
                  remove={async () => {
                    if (row._count.products) throw new Error('请先移走该分类下的产品。');
                    if (hasChildren) throw new Error('请先移走该分类下的子分类。');
                    await managerRequest(`/api/categories/${row.id}`, { method: 'DELETE' });
                    refresh();
                  }} />
              </div>
              {open && hasChildren && renderGroup(row.id)}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ManagerPage title="分类管理" actions={<Button onClick={() => setEditing(null)}><Plus />新建分类</Button>}>
      <Panel title={`产品分类 · ${categories.length}`} description="使用箭头调整排序。将分类拖到一级分类上，或编辑上级分类，即可变更层级。">
        <Results loading={loading} error={error} refresh={refresh} empty={categories.length ? undefined : '暂无分类'}>
          {renderGroup(null)}
        </Results>
      </Panel>
      {editing !== undefined && <CategoryEditor item={editing} categories={categories} onClose={() => setEditing(undefined)} refresh={refresh} />}
    </ManagerPage>
  );
}
