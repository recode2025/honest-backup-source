'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { App, Button, Form, Input, InputNumber, Segmented, Tooltip, type FormInstance } from 'antd'
import { Bold, Eye, Heading2, Images, List, Pencil, Trash2 } from 'lucide-react'
import dynamic from 'next/dynamic'
import { Editor } from './Workspace'
import { request, failure } from './client'
import { PickModal } from './Media'
import { getLocalizedContent } from '@/utils/locale'
import { validLink } from '@/lib/links'

const Markdown = dynamic(() => import('@/components/site/Markdown'))
export type Languages = { zh: string; en: string; ja: string }
type Language = keyof Languages
export function languages(value: unknown): Languages {
  if (typeof value === 'string' && value.startsWith('{')) {
    try { value = JSON.parse(value) } catch { /* plain text */ }
  }
  if (typeof value === 'string') return { zh: value, en: '', ja: '' }
  const content = value as Partial<Languages> | undefined
  return { zh: content?.zh || '', en: content?.en || '', ja: content?.ja || '' }
}
export const zh = (value: unknown) => getLocalizedContent(value, 'zh')
const language = createContext<Language>('zh')
export function LanguageFields({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Language>('zh')
  return <language.Provider value={lang}>
    <div className="admin-language">
      <Segmented value={lang} options={[{ label: '中文', value: 'zh' },{ label: 'English', value: 'en' },{ label: '日本語', value: 'ja' }]}
        onChange={value => set(value as Language)} />
      <small>未翻译时显示中文</small>
    </div>
    {children}
  </language.Provider>
}

type InputProps = { id?: string; rows?: number; max?: number; value?: unknown; onChange?: (value: Languages) => void; placeholder?: string; markdown?: boolean }

export default function MultiLangInput({ rows, max, value, onChange, id, placeholder, markdown }: InputProps) {
  const lang = useContext(language)
  const [preview, setPreview] = useState(false)
  const [choose, setChoose] = useState(false)
  const obj = languages(value)
  const update = (text: string) => onChange?.({ ...obj, [lang]: text })
  const props = { id, value: obj[lang], placeholder: placeholder || (lang !== 'zh' ? obj.zh : ''), maxLength: max || (rows ? 1600 : 200),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => update(e.target.value) }
  if (!markdown) return rows ? <Input.TextArea autoSize={{ minRows: rows, maxRows: 16 }} {...props} /> : <Input {...props} />
  function insert(prefix: string, suffix = '', fallback = '') {
    const area = id ? document.getElementById(id) as HTMLTextAreaElement | null : null
    const text = obj[lang]
    const start = area?.selectionStart ?? text.length, end = area?.selectionEnd ?? text.length
    const selection = text.slice(start, end) || fallback
    update(text.slice(0,start) + prefix + selection + suffix + text.slice(end))
    requestAnimationFrame(() => {
      area?.focus()
      area?.setSelectionRange(start + prefix.length, start + prefix.length + selection.length)
    })
  }
  return <div className="markdown-input">
    <div className="md-tools">
      <Tooltip title="加粗"><Button aria-label="加粗" type="text" disabled={preview} icon={<Bold size={16} />} onClick={() => insert('**','**','加粗文字')} /></Tooltip>
      <Tooltip title="小标题"><Button aria-label="小标题" type="text" disabled={preview} icon={<Heading2 size={17} />} onClick={() => insert('\n## ', '\n', '标题')} /></Tooltip>
      <Tooltip title="列表"><Button aria-label="列表" type="text" disabled={preview} icon={<List size={17} />} onClick={() => insert('\n- ', '', '内容')} /></Tooltip>
      <Button type="text" disabled={preview} icon={<Images size={16} />} onClick={() => setChoose(true)}>图片</Button>
      <Button type="text" icon={preview ? <Pencil size={15} /> : <Eye size={16} />} onClick={() => setPreview(v => !v)}>{preview ? '编辑' : '预览'}</Button>
    </div>
    {preview ? <Markdown text={obj[lang] || obj.zh || '暂无内容'} /> :
      <Input.TextArea {...props} maxLength={100000} autoSize={{ minRows: rows || 7, maxRows: 21 }} variant="borderless" />}
    {choose && <PickModal close={() => setChoose(false)} choose={url => { setChoose(false); insert('\n\n![](' + url + ')\n\n') }} />}
  </div>
}

export const must = [{ required: true, message: '请填写此项' }]
export const requiredZh = [{ validator: (_: unknown, value: unknown) => languages(value).zh.trim() ? Promise.resolve() : Promise.reject(new Error('请填写中文内容')) }]
export const linkRules = [{ validator: (_: unknown, value?: string) => value && validLink(value.trim()) ? Promise.resolve() : Promise.reject(new Error('请输入站内路径或完整网址')) }]

export function SortOrder() {
  return <Form.Item label="排序" name="order" rules={must}><InputNumber min={-1000000} max={1000000} precision={0} style={{ width: '100%' }} placeholder="数值小的排在前面" /></Form.Item>
}

export function DynamicFields({ type }: { type: 'features' | 'specs' }) {
  const specs = type === 'specs'
  return <Form.List name={type}>{(fields, { add, remove }) => <>
    {fields.map(({ key, name }) => <div key={key} className="admin-list-field">
      {specs ? <>
        <Form.Item name={[name,'key']} rules={requiredZh}><MultiLangInput placeholder="参数名" max={120} /></Form.Item>
        <Form.Item name={[name,'value']} rules={requiredZh}><MultiLangInput placeholder="参数值" max={500} /></Form.Item>
      </> : <Form.Item name={name} rules={requiredZh}><MultiLangInput placeholder="产品特点" max={500} /></Form.Item>}
      <Button icon={<Trash2 size={16} />} type="text" aria-label="移除" onClick={() => remove(name)} />
    </div>)}
    <Button type="dashed" onClick={() => add(specs ? { key: languages(''), value: languages('') } : languages(''))}>{specs ? '添加参数' : '添加特点'}</Button>
  </>}</Form.List>
}

export function RecordForm<T extends object>({ title, values, save, close, children, width, form: supplied }: {
  title: string; values: Partial<T>; save: (values: T) => Promise<void>; close: () => void; children: ReactNode; width?: number; form?: FormInstance<T>
}) {
  const [form] = Form.useForm<T>(supplied)
  const [saving, setSaving] = useState(false)
  const { message, modal } = App.useApp()
  function cancel() {
    if (saving) return
    if (form.isFieldsTouched()) {
      modal.confirm({ title: '放弃未保存的修改？', okText: '放弃修改', cancelText: '继续编辑', onOk: close })
    } else close()
  }
  async function submit(data: T) {
    setSaving(true)
    try { await save(data); close(); message.success('已保存') }
    catch (err) { message.error(failure(err)) }
    finally { setSaving(false) }
  }

  return <Editor title={title} close={cancel} save={form.submit} saving={saving} size={width}>
    <Form form={form} layout="vertical" initialValues={values} onFinish={submit} requiredMark={false} scrollToFirstError={{ focus: true }}
      onFinishFailed={() => message.warning('请检查表单中的提示')}>{children}</Form>
  </Editor>
}

export function useMutate(reload: () => void) {
  const { message } = App.useApp()
  return async (url: string, method: string, body?: unknown) => {
    try { await request(url, method, body); reload(); message.success(method === 'DELETE' ? '已删除' : '已更新') }
    catch (err) { message.error(failure(err)) }
  }
}
