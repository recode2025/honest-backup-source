'use client';

import { useId, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import MailNotification from '@/components/admin/MailNotification';
import { isMailbox, isMailHost } from '@/lib/mail-settings';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import OssUpload from '@/components/OssUpload';
import { Choice, Results, useUploadTracker, writeContent } from '@/components/admin/ContentUI';
import { Field, ManagerPage, Panel, useManagerData } from '@/components/admin/ManagerUI';
import MultiLangInput, { hasTranslation, type Language, LanguagePicker, translations } from '@/components/admin/MultiLangInput';
import { sections, type ItemList, type SettingField } from '@/lib/settings-fields';
import { ConversionTool, DatabaseExport } from './maintenance';

type Config = Record<string, string>;
type ListRow = Record<string, unknown>;

function readRows(raw?: string): ListRow[] | null {
  if (!raw) return [];
  try {
    const rows = JSON.parse(raw);
    if (Array.isArray(rows) && rows.every(row => !!row && typeof row === 'object')) return rows;
  } catch {
    // A malformed list must not be replaced with an empty one when another field is saved.
  }
  return null;
}

function EditableList({ list, raw, language, onChange }: {
  list: ItemList;
  raw?: string;
  language: Language;
  onChange: (rows: ListRow[]) => void;
}) {
  const id = useId();
  const parsed = readRows(raw);
  if (!parsed) return <p role="alert" className="text-sm text-destructive">{list.label}数据无法解析，已保留原内容。</p>;
  const rows = parsed;
  function update(index: number, key: string, value: unknown) {
    onChange(rows.map((row, i) => i === index ? { ...row, [key]: value } : row));
  }
  function move(index: number, to: number) {
    const next = rows.slice();
    next.splice(to, 0, ...next.splice(index, 1));
    onChange(next);
  }
  return (
    <div className="mt-5 grid gap-4 border-t pt-4">
      {rows.map((row, i) => (
        <div key={i} className="grid min-w-0 grid-cols-1 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h3 className="text-sm font-semibold">{list.label} {i + 1}</h3>
            <div className="flex">
              <Button type="button" size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, i - 1)}
                aria-label={`上移${list.label} ${i + 1}`}><ArrowUp /></Button>
              <Button type="button" size="icon" variant="ghost" disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}
                aria-label={`下移${list.label} ${i + 1}`}><ArrowDown /></Button>
              <Button type="button" size="icon" variant="ghost" className="text-destructive"
                aria-label={`移除${list.label} ${i + 1}`} onClick={() => onChange(rows.filter((_, index) => index !== i))}><Trash2 /></Button>
            </div>
          </div>
          <div className={list.fields.length > 1 ? 'grid gap-4 md:grid-cols-2' : 'grid gap-4'}>
            {list.fields.map(field => field.kind ? (
              <MultiLangInput key={field.key} label={field.label} language={language} value={row[field.key]}
                isTextArea={field.kind === 'paragraph'} onChange={value => update(i, field.key, value)} />
            ) : (
              <Field key={field.key} label={field.label} htmlFor={`${id}-${i}-${field.key}`}>
                <Input id={`${id}-${i}-${field.key}`} value={String(row[field.key] ?? '')}
                  onChange={event => update(i, field.key, event.target.value)} />
              </Field>
            ))}
          </div>
        </div>
      ))}
      <Button variant="outline" type="button" className="justify-self-start" onClick={() => onChange([...rows, {}])}>
        <Plus />添加{list.label}
      </Button>
    </div>
  );
}

function SettingControl({ field, language, initial, draft, onChange, trackUpload }: {
  field: SettingField;
  language: Language;
  initial?: string;
  draft?: string;
  onChange: (text?: string) => void;
  trackUpload: (started: boolean) => void;
}) {
  const { key, kind, label, options } = field;
  const value = draft ?? initial ?? '';
  if (kind === 'translated' || kind === 'paragraph') {
    return <MultiLangInput label={label} language={language} value={value} isTextArea={kind === 'paragraph'}
      onChange={text => onChange(JSON.stringify(text))} />;
  }
  if (kind === 'image' || kind === 'banner') {
    return (
      <Field label={label}>
        <OssUpload value={value} showStyleConfig={kind === 'banner'} onUploadingChange={trackUpload}
          onChange={url => onChange(Array.isArray(url) ? url[0] || '' : url)} />
      </Field>
    );
  }
  if (options) {
    return <Choice label={label} value={value || options[0].value} options={options} onChange={onChange} />;
  }
  if (kind === 'password') {
    return (
      <Field label={label} htmlFor={key} hint={field.hint}>
        <Input id={key} type="password" value={draft || ''} autoComplete="new-password"
          placeholder={initial && draft !== '' ? '已配置，留空保留原值' : '尚未配置'}
          onChange={event => onChange(event.target.value || undefined)} />
        {initial && (
          <button type="button" className="min-h-11 justify-self-start text-sm text-primary hover:underline md:min-h-7"
            onClick={() => onChange(draft === '' ? undefined : '')}>
            {draft === '' ? '保存时将清除，点击撤销' : '清除已保存的值'}
          </button>
        )}
      </Field>
    );
  }

  return (
    <Field label={label} htmlFor={key} hint={field.hint}>
      <Input id={key} type={kind || 'text'} value={value} placeholder={field.placeholder}
        onChange={event => onChange(event.target.value)} />
    </Field>
  );
}

export default function SettingsPage() {
  const { data, error, loading, refresh } = useManagerData<Config>('/api/config');
  const [draft, setDraft] = useState<Config>({});
  const search = useSearchParams();
  const section = sections.find(item => item.key === search.get('section'))?.key ?? 'basic';
  function setSection(next: string) {
    const url = new URL(window.location.href);
    if (next === 'basic') url.searchParams.delete('section');
    else url.searchParams.set('section', next);
    window.history.replaceState(null, '', url.toString());
  }
  const [language, setLanguage] = useState<Language>('zh');
  const [saving, setSaving] = useState(false);
  const { uploading, trackUpload } = useUploadTracker();
  const dirty = Object.keys(draft).length > 0;

  // Keep edits across tabs. Post only changed keys so masked credentials and untouched
  // translated content can never overwrite their original values.
  function change(key: string, value?: string) {
    setDraft(previous => {
      const next = { ...previous };
      if (value === undefined || value === data?.[key]) delete next[key];
      else next[key] = value;
      return next;
    });
  }

  async function save() {
    if (!dirty || saving || uploading || loading) return;
    if (draft.title !== undefined && !hasTranslation(translations(draft.title))) {
      setSection('basic');
      toast.error('请至少填写一种语言的网站名称。');
      return;
    }
    if (draft.email && !isMailbox(draft.email)) {
      setSection('basic');
      toast.error('请检查联系邮箱的格式。');
      return;
    }
    if (draft.smtp_host && !isMailHost(draft.smtp_host)) {
      setSection('email');
      toast.error('请填写正确的 SMTP 服务器地址，不需要协议和端口。');
      return;
    }
    if ([draft.smtp_to, draft.smtp_from].some(value => value && !isMailbox(value))) {
      setSection('email');
      toast.error('收件邮箱和发件邮箱各限一个有效邮箱地址。');
      return;
    }
    if (draft.smtp_port && (!Number.isInteger(Number(draft.smtp_port)) || Number(draft.smtp_port) < 1 || Number(draft.smtp_port) > 65535)) {
      setSection('email');
      toast.error('请输入 1 至 65535 之间的 SMTP 端口号。');
      return;
    }
    if ([draft.siteUrl, draft.oss_domain].some(url => url && !/^https?:\/\/[^\s/]+/i.test(url))) {
      toast.error('站点地址和自定义域名需要包含 http:// 或 https://。');
      return;
    }
    setSaving(true);
    try {
      await writeContent('/api/config', draft);
      setDraft({});
      refresh();
      toast.success('已保存网站设置');
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '保存失败，请重试。');
    } finally {
      setSaving(false);
    }
  }

  return (
    <ManagerPage title="网站设置" description="更改会保留在各个标签页中，保存后统一生效。"
      actions={
        <>
          {dirty && <Button variant="ghost" onClick={() => setDraft({})} disabled={saving || uploading}><Undo2 />还原更改</Button>}
          <Button onClick={save} disabled={!dirty || saving || uploading || loading || !!error}>
            <Save />{uploading ? '上传中…' : saving ? '保存中…' : '保存设置'}
          </Button>
        </>
      }>
      <Results loading={loading} error={error} refresh={refresh}>
        <Tabs value={section} onValueChange={setSection} className="min-w-0 gap-4">
          <TabsList className="grid w-full grid-cols-3 gap-1 rounded-xl border bg-card p-1 group-data-[orientation=horizontal]/tabs:h-auto lg:grid-cols-6" aria-label="设置分组">
            {sections.map(({ key, title }) => (
              <TabsTrigger key={key} disabled={saving || uploading} value={key}
                className="h-auto min-h-10 min-w-0 rounded-lg whitespace-normal text-muted-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground">
                {title}
              </TabsTrigger>
            ))}
          </TabsList>
          {sections.map(({ key, groups, translated }) => (
            <TabsContent key={key} value={key}>
              <fieldset disabled={saving} className="grid min-w-0 grid-cols-1 gap-5">
                {translated && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium">编辑语言</span>
                    <LanguagePicker value={language} onChange={setLanguage} />
                  </div>
                )}
                {key === 'email' && <MailNotification dirty={dirty} />}
                {key === 'email' && data?.smtp_pass && draft.smtp_host !== undefined && !draft.smtp_pass &&
                  <p role="status" className="text-sm text-destructive">更换服务器会清除旧授权码，请填写新的授权码后保存。</p>}
                {groups.map(group => (
                  <Panel key={group.title} title={group.title}>
                    <div className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
                      {group.fields.map(field => (
                        <SettingControl key={field.key} field={field} language={language}
                          initial={data?.[field.key]} draft={draft[field.key]}
                          onChange={value => change(field.key, value)} trackUpload={trackUpload} />
                      ))}
                    </div>
                    {group.lists?.map(list => (
                      <EditableList key={list.key} list={list} language={language}
                        raw={draft[list.key] ?? data?.[list.key]}
                        onChange={rows => change(list.key, JSON.stringify(rows))} />
                    ))}
                  </Panel>
                ))}
                {key === 'storage' && <ConversionTool domain={draft.oss_domain ?? data?.oss_domain} onComplete={refresh} />}
                {key === 'database' && <DatabaseExport />}
                {groups.length > 1 && dirty && (
                  <Button className="justify-self-end" onClick={save} disabled={saving || uploading}><Save />保存设置</Button>
                )}
              </fieldset>
            </TabsContent>
          ))}
        </Tabs>
      </Results>
    </ManagerPage>
  );
}
