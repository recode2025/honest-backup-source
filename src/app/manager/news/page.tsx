'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import OssUpload from '@/components/OssUpload';
import MarkdownEditor from '@/components/admin/MarkdownEditor';
import MultiLangInput, { displayText, hasTranslation, type Language, LanguagePicker, translations } from '@/components/admin/MultiLangInput';
import { Field, ManagerPage, Pagination, Panel, managerRequest, useManagerData } from '@/components/admin/ManagerUI';
import { Choice, EditorDialog, ItemActions, Results, SearchField, Thumbnail, useUploadTracker, writeContent } from '@/components/admin/ContentUI';

type Article = {
  id: number;
  title: unknown;
  summary: unknown;
  content: unknown;
  author: string;
  date: string;
  image: string | null;
  status: string;
};

function ArticleEditor({ article, onClose, refresh }: {
  article: Article | null;
  onClose: () => void;
  refresh: () => void;
}) {
  const [language, setLanguage] = useState<Language>('zh');
  const [title, setTitle] = useState(translations(article?.title));
  const [summary, setSummary] = useState(translations(article?.summary));
  const [content, setContent] = useState(translations(article?.content));
  const [date, setDate] = useState(() => article?.date?.slice(0, 10) || new Date().toLocaleDateString('sv-SE'));
  const [author, setAuthor] = useState(article?.author || 'Admin');
  const [status, setStatus] = useState(article?.status || 'published');
  const [image, setImage] = useState(article?.image || '');
  const { uploading, trackUpload } = useUploadTracker();

  async function save() {
    if (uploading) throw new Error('图片上传完成后即可保存。');
    if (!hasTranslation(title)) throw new Error('请至少填写一种语言的新闻标题。');
    await writeContent(article ? `/api/news/${article.id}` : '/api/news', {
      title, summary, content, author, date, image, status,
    }, article ? 'PUT' : 'POST');
    toast.success('已保存新闻');
    refresh();
  }

  return (
    <EditorDialog title={article ? '编辑新闻' : '新建新闻'} wide description="至少填写一种语言的新闻标题。切换语言后，可分别编辑标题、摘要和正文。"
      onClose={onClose} onSave={save}>
      <fieldset disabled={uploading}><LanguagePicker value={language} onChange={setLanguage} /></fieldset>
      <MultiLangInput language={language} label="新闻标题" value={title} onChange={setTitle} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="发布日期" htmlFor="article-date">
          <Input id="article-date" type="date" value={date} required onChange={event => setDate(event.target.value)} />
        </Field>
        <Field label="作者" htmlFor="article-author">
          <Input id="article-author" value={author} onChange={event => setAuthor(event.target.value)} />
        </Field>
        <Choice label="状态" value={status} onChange={setStatus}
          options={[{ value: 'published', label: '已发布' }, { value: 'draft', label: '草稿' }]} />
      </div>
      <MultiLangInput language={language} label="摘要" value={summary} onChange={setSummary} isTextArea />
      <MarkdownEditor language={language} value={content[language]} onUploading={trackUpload}
        onChange={text => setContent(previous => ({ ...previous, [language]: text }))} />
      <Field label="封面图片">
        <OssUpload onUploadingChange={trackUpload} value={image} onChange={url => setImage(Array.isArray(url) ? url[0] || '' : url)} />
      </Field>
    </EditorDialog>
  );
}

const pageSize = 10;

export default function NewsManagement() {
  const { data, error, loading, refresh } = useManagerData<{ data: Article[] }>('/api/news');
  const [editing, setEditing] = useState<Article | null>();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const filter = query.trim().toLowerCase();
  const articles = (data?.data || []).filter(item =>
    !filter || [...Object.values(translations(item.title)), item.author].some(value => value?.toLowerCase().includes(filter)));
  const current = Math.min(page, Math.max(1, Math.ceil(articles.length / pageSize)));

  return (
    <ManagerPage title="新闻管理" actions={<Button onClick={() => setEditing(null)}><Plus />新建新闻</Button>}>
      <Panel title={`全部新闻 · ${articles.length}`}
        actions={<SearchField label="搜索标题或作者" value={query} onChange={value => { setQuery(value); setPage(1); }} />}>
        <Results loading={loading} error={error} refresh={refresh}
          empty={articles.length ? undefined : filter ? '没有匹配的新闻' : '暂无新闻'}>
          <ul className="divide-y border-t">
            {articles.slice((current - 1) * pageSize, current * pageSize).map(article => {
              const title = displayText(article.title);
              return (
                <li key={article.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 basis-full items-center gap-3 sm:flex-1">
                    <Thumbnail name={title} src={article.image} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium wrap-anywhere">{title}</p>
                      <p className="text-sm wrap-anywhere text-muted-foreground">
                        <time dateTime={article.date}>{article.date.slice(0, 10)}</time>
                        {article.author && ` · ${article.author}`}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-lg bg-muted px-2.5 py-1 text-sm">{article.status === 'draft' ? '草稿' : '已发布'}</span>
                  <ItemActions name={title} edit={() => setEditing(article)}
                    remove={async () => {
                      await managerRequest(`/api/news/${article.id}`, { method: 'DELETE' });
                      refresh();
                    }} />
                </li>
              );
            })}
          </ul>
          <Pagination page={current} pageSize={pageSize} total={articles.length} onChange={setPage} />
        </Results>
      </Panel>
      {editing !== undefined && <ArticleEditor article={editing} onClose={() => setEditing(undefined)} refresh={refresh} />}
    </ManagerPage>
  );
}
