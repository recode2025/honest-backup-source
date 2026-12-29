'use client';

import { useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import remarkGfm from 'remark-gfm';
import { Bold, Code, Heading2, ImagePlus, Italic, Link2, List, ListOrdered, Quote, Strikethrough, Table2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { managerRequest } from './ManagerUI';
import type { Language } from './MultiLangInput';

const Markdown = dynamic(() => import('react-markdown'));
const formatting = [
  { label: '二级标题', icon: Heading2, prefix: '## ', block: true },
  { label: '加粗', icon: Bold, prefix: '**', suffix: '**' },
  { label: '斜体', icon: Italic, prefix: '*', suffix: '*' },
  { label: '删除线', icon: Strikethrough, prefix: '~~', suffix: '~~' },
  { label: '引用', icon: Quote, prefix: '> ', block: true },
  { label: '项目列表', icon: List, prefix: '- ', block: true },
  { label: '编号列表', icon: ListOrdered, prefix: '1. ', block: true },
  { label: '代码', icon: Code, prefix: '`', suffix: '`' },
  { label: '链接', icon: Link2, prefix: '[', suffix: '](https://)' },
  { label: '表格', icon: Table2, prefix: '| ', suffix: ' | 参数 |\n| --- | --- |\n|  |  |\n', block: true },
];

export default function MarkdownEditor({ value, language, onChange, onUploading }: {
  value: string;
  language: Language;
  onChange: (text: string) => void;
  onUploading: (uploading: boolean) => void;
}) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(false);
  const [uploading, setUploading] = useState(false);

  function insert(prefix: string, suffix = '', block = false, image = false) {
    const control = editor.current;
    if (!control) return;
    const { selectionStart: start, selectionEnd: end } = control;
    if (block && start && value[start - 1] !== '\n') prefix = '\n' + prefix;
    const selected = value.slice(start, end);
    const position = start + prefix.length;
    onChange(value.slice(0, start) + prefix + selected + suffix + value.slice(end));
    requestAnimationFrame(() => {
      control.focus();
      control.setSelectionRange(position, position + (image ? 0 : selected.length));
    });
  }

  async function upload(files: File[]) {
    if (!files.length || uploading) return;
    setUploading(true);
    onUploading(true);
    try {
      const uploaded = await Promise.all(files.map(async file => {
        const body = new FormData();
        body.append('file', file);
        body.append('scope', 'private');
        const { url } = await managerRequest<{ url: string }>('/api/oss/upload', { method: 'POST', body });
        if (!url) throw new Error('上传失败，请重新选择图片。');
        return `![](<${url}>)`;
      }));
      insert(uploaded.join('\n') + '\n', '', true, true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '图片上传失败，请重试。');
    } finally {
      setUploading(false);
      onUploading(false);
    }
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="article-content" className="text-sm font-medium">正文 · Markdown</label>
        <Button type="button" variant="outline" disabled={uploading} aria-pressed={preview}
          onClick={() => setPreview(!preview)}>{preview ? '继续编辑' : '预览正文'}</Button>
      </div>
      <div className="min-w-0 rounded-xl border">
        <div className={preview ? 'hidden' : 'flex flex-wrap items-center gap-0.5 rounded-t-xl border-b bg-muted p-1'}>
          {formatting.map(({ icon: Icon, label, prefix, suffix, block }) =>
            <Button key={label} type="button" variant="ghost" size="icon" disabled={uploading}
              aria-label={label} title={label} onClick={() => insert(prefix, suffix, block)}>
              <Icon />
            </Button>)}
          <Button type="button" variant="ghost" disabled={uploading} onClick={() => picker.current?.click()}>
            <ImagePlus />{uploading ? '正在上传…' : '插入图片'}
          </Button>
          <input ref={picker} type="file" accept="image/*" hidden multiple
            onChange={event => {
              void upload(Array.from(event.target.files || []));
              event.target.value = '';
            }} />
        </div>
        <Textarea id="article-content" value={value} lang={language} readOnly={uploading}
          className={preview ? 'hidden' : 'min-h-56 resize-y rounded-t-none border-0 p-4 leading-relaxed shadow-none'}
          placeholder="输入 Markdown 正文，或粘贴图片。"
          onChange={event => onChange(event.target.value)}
          onKeyDown={event => {
            if (uploading || !(event.ctrlKey || event.metaKey)) return;
            const format = ({ b: '**', i: '*' } as Record<string, string>)[event.key.toLowerCase()];
            if (format) { event.preventDefault(); insert(format, format); }
          }}
          onPaste={event => {
            const images = Array.from(event.clipboardData.files).filter(file => file.type.startsWith('image/'));
            if (images.length) { event.preventDefault(); void upload(images); }
          }}
          onDragOver={event => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
          onDrop={event => {
            const images = Array.from(event.dataTransfer.files).filter(file => file.type.startsWith('image/'));
            if (images.length) { event.preventDefault(); void upload(images); }
          }} />
        {preview && (
          <article lang={language} className="min-h-56 space-y-3 overflow-x-auto p-4 leading-relaxed wrap-anywhere [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_h1]:text-2xl [&_h2]:text-xl [&_h3]:text-lg [&_ol]:list-decimal [&_ol]:pl-6 [&_pre]:overflow-auto [&_pre]:bg-muted [&_pre]:p-3 [&_td]:border [&_td]:p-2 [&_th]:border [&_th]:p-2 [&_ul]:list-disc [&_ul]:pl-6">
            {value ? <Markdown remarkPlugins={[remarkGfm]} components={{
              a: props => <a href={props.href} target="_blank" rel="noopener noreferrer">{props.children}</a>,
            }}>{value}</Markdown> : <p className="text-muted-foreground">还没有正文。</p>}
          </article>
        )}
      </div>
    </div>
  );
}
