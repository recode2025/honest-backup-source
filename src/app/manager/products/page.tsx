'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import OssUpload from '@/components/OssUpload';
import { Field, LoadError, ManagerPage, Panel, managerRequest, useManagerData } from '@/components/admin/ManagerUI';
import { type Category, Choice, EditorDialog, ItemActions, OrderControls, Results, SearchField, Thumbnail, useUploadTracker, writeContent } from '@/components/admin/ContentUI';
import MultiLangInput, { displayText, hasTranslation, type Language, LanguagePicker, translations } from '@/components/admin/MultiLangInput';

type Product = {
  id: number;
  name: unknown;
  categoryId: number | null;
  categoryRel?: Category;
  image: string | null;
  images: string[];
  summary: unknown;
  description: unknown;
  status: string;
};

function ProductEditor({ item, onClose, refresh }: {
  item: Product | null;
  onClose: () => void;
  refresh: () => void;
}) {
  const [language, setLanguage] = useState<Language>('zh');
  const [name, setName] = useState(translations(item?.name));
  const [summary, setSummary] = useState(translations(item?.summary));
  const [description, setDescription] = useState(translations(item?.description));
  const [categoryId, setCategoryId] = useState(item?.categoryId?.toString() || 'none');
  const [status, setStatus] = useState(item?.status || 'active');
  const [image, setImage] = useState(item?.image || '');
  const [images, setImages] = useState(item?.images || []);
  const { uploading, trackUpload } = useUploadTracker();
  const categories = useManagerData<{ data: Category[] }>('/api/categories');
  const options = categories.data?.data || [];
  const categoryOptions = options.map(category => {
    const parent = options.find(entry => entry.id === category.parentId);
    return { value: String(category.id), label: [parent && displayText(parent.name), displayText(category.name)].filter(Boolean).join(' / ') };
  });
  async function save() {
    if (uploading) throw new Error('图片上传完成后即可保存。');
    if (!hasTranslation(name)) throw new Error('请至少填写一种语言的产品名称。');
    await writeContent(item ? `/api/products/${item.id}` : '/api/products', {
      name, summary, description, status, image, images, categoryId: categoryId === 'none' ? null : Number(categoryId),
    }, item ? 'PUT' : 'POST');
    toast.success('已保存产品');
    refresh();
  }
  return (
    <EditorDialog title={item ? '编辑产品' : '添加产品'} description="至少填写一种语言的产品名称。分类、状态和图片适用于所有语言。"
      onClose={onClose} onSave={save}>
      <LanguagePicker value={language} onChange={setLanguage} />
      <MultiLangInput label="产品名称" language={language} value={name} onChange={setName} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Choice label="分类" value={categoryId} onChange={setCategoryId}
          disabled={categories.loading || !!categories.error}
          options={[{ value: 'none', label: '未分类' }, ...categoryOptions]} />
        <Choice label="状态" value={status} onChange={setStatus}
          options={[{ value: 'active', label: '已发布' }, { value: 'draft', label: '草稿' }]} />
      </div>
      {categories.error && <LoadError message="分类加载失败" retry={categories.refresh} />}
      <MultiLangInput label="简述" language={language} value={summary} isTextArea onChange={setSummary} />
      <MultiLangInput label="产品描述" language={language} value={description} isTextArea onChange={setDescription} />
      <Field label="封面图片">
        <OssUpload onUploadingChange={trackUpload} value={image} onChange={url => setImage(Array.isArray(url) ? url[0] || '' : url)} />
      </Field>
      <Field label="详情图集" hint="未添加详情图片时，使用封面图片。">
        <OssUpload onUploadingChange={trackUpload} maxCount={Math.max(8, images.length)} value={images}
          onChange={urls => setImages(Array.isArray(urls) ? urls : urls ? [urls] : [])} />
      </Field>
    </EditorDialog>
  );
}

export default function ProductManagement() {
  const { data, loading, error, refresh } = useManagerData<{ data: Product[] }>('/api/products');
  const [editing, setEditing] = useState<Product | null>();
  const [query, setQuery] = useState('');
  const [sorting, setSorting] = useState(false);
  const [dragging, setDragging] = useState<number>();
  const [target, setTarget] = useState<number>();
  const filter = query.trim().toLowerCase();
  const products = data?.data || [];
  const visible = filter ? products.filter(product =>
    [...Object.values(translations(product.name)), ...Object.values(translations(product.categoryRel?.name))]
      .some(value => value.toLowerCase().includes(filter))
  ) : products;

  async function move(from: number, to: number) {
    if (sorting || filter || from === to || !products[from] || !products[to]) return;
    const next = products.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    setSorting(true);
    try {
      await writeContent('/api/products/reorder', { updates: next.map(({ id }, order) => ({ id, order })) });
      toast.success('已更新产品排序');
      refresh();
    } catch {
      toast.error('排序未保存，请重试。');
    } finally {
      setSorting(false);
    }
  }

  return (
    <ManagerPage title="产品管理" actions={<Button onClick={() => setEditing(null)}><Plus />添加产品</Button>}>
      <Panel title={`产品目录 · ${visible.length}`} description={filter ? '清空搜索后可调整顺序。' : '拖动产品或使用箭头调整展示顺序。'}
        actions={<SearchField label="搜索产品或分类" value={query} onChange={setQuery} />}>
        <Results error={error} loading={loading} refresh={refresh} empty={visible.length ? undefined : filter ? '没有匹配的产品' : '暂无产品'}>
          <ul className="divide-y border-t" aria-busy={sorting}>
            {visible.map((product, index) => {
              const name = displayText(product.name);
              return (
                <li key={product.id} draggable={!filter && !sorting}
                  onDragStart={event => {
                    event.dataTransfer.setData('text/plain', String(product.id));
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
                  data-target={target === index}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 data-[target=true]:bg-muted md:cursor-grab md:active:cursor-grabbing">
                  <div className="flex min-w-0 basis-full items-center gap-3 md:flex-1">
                    <Thumbnail src={product.image || product.images?.[0]} name={name} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium wrap-anywhere">{name}</p>
                      <p className="text-sm wrap-anywhere text-muted-foreground">
                        {product.categoryRel ? displayText(product.categoryRel.name) : '未分类'}
                      </p>
                    </div>
                    <span className="rounded-lg bg-muted px-2.5 py-1 text-sm">
                      {product.status === 'active' ? '已发布' : '草稿'}
                    </span>
                  </div>
                  {!filter && <OrderControls name={name} index={index} count={products.length} move={to => move(index, to)} disabled={sorting} />}
                  <ItemActions name={name} disabled={sorting} edit={() => setEditing(product)}
                    remove={async () => {
                      await managerRequest(`/api/products/${product.id}`, { method: 'DELETE' });
                      refresh();
                    }} />
                </li>
              );
            })}
          </ul>
        </Results>
      </Panel>
      {editing !== undefined && <ProductEditor item={editing} onClose={() => setEditing(undefined)} refresh={refresh} />}
    </ManagerPage>
  );
}
