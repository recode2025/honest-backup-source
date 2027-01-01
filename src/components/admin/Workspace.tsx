'use client'

import type { ReactNode } from 'react'
import { Alert, Button, Drawer, Empty, Form, Input, Popconfirm, Space, Table, Tooltip, type TableProps } from 'antd'
import { ArrowDown, ArrowUp, Pencil, Plus, RefreshCw, Search, Trash2 } from 'lucide-react'
import Image from 'next/image'

export function Title({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return <div className="admin-title"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{children && <div className="title-actions">{children}</div>}</div>
}

export function Add({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <Button type="primary" icon={<Plus size={17} />} onClick={onClick}>{children}</Button>
}

export function ErrorNotice({ error, reload }: { error?: string; reload: () => void }) {
  return error ? <Alert type="error" showIcon title={error} action={<Button size="small" onClick={reload}>重新加载</Button>} /> : null
}

export function Toolbar({ placeholder, value, onChange, children, reload }: {
  placeholder?: string; value?: string; onChange?: (value: string) => void; children?: ReactNode; reload?: () => void
}) {
  return <div className="admin-toolbar">
    {onChange && <Input allowClear placeholder={placeholder || '搜索'} aria-label={placeholder || '搜索'} prefix={<Search size={16} />} value={value} onChange={e => onChange(e.target.value)} />}
    {children}
    {reload && <Tooltip title="刷新"><Button className="refresh-button" icon={<RefreshCw size={16} />} aria-label="刷新" onClick={reload} /></Tooltip>}
  </div>
}

export function Records<T extends object>(props: TableProps<T>) {
  return <Table<T> rowKey="id" scroll={{ x: 800 }} locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无匹配记录" /> }}
    pagination={{ defaultPageSize: 10, pageSizeOptions: [10,20,50], showSizeChanger: true, showTotal: n => '共 ' + n + ' 条', hideOnSinglePage: true }}
    {...props} />
}

export function Status({ children, tone = 'live' }: { children: ReactNode; tone?: 'wait' | 'live' | 'muted' | 'blue' | 'bad' }) {
  return <span className={'admin-status tone-' + tone}><i />{children}</span>
}

export function Thumbnail({ src, cover = false }: { src?: string | null; cover?: boolean }) {
  return <span className={'admin-thumb' + (cover ? ' wide' : '')}>{src ? <Image alt="" src={src} width={128} height={86} unoptimized={!src.startsWith('/media/')} /> : '—'}</span>
}

export function Actions({ edit, remove, up, down, extra, label }: {
  edit?: () => void; remove?: () => void; up?: () => void; down?: () => void; extra?: ReactNode; label?: string
}) {
  return <div className="row-actions">
    {up && <Tooltip title="上移"><Button type="text" aria-label="上移" size="small" icon={<ArrowUp size={16} />} onClick={up} /></Tooltip>}
    {down && <Tooltip title="下移"><Button type="text" aria-label="下移" size="small" icon={<ArrowDown size={16} />} onClick={down} /></Tooltip>}
    {extra}
    {edit && <Tooltip title="编辑"><Button type="text" aria-label="编辑" size="small" icon={<Pencil size={15} />} onClick={edit} /></Tooltip>}
    {remove && <Popconfirm title={label || '确定删除这条记录？'} description="删除后无法恢复" onConfirm={remove} okText="删除" okButtonProps={{ danger: true }}>
      <Button type="text" size="small" danger aria-label="删除" icon={<Trash2 size={16} />} />
    </Popconfirm>}
  </div>
}

export function Editor({ title, children, close, save, saving, size = 640, label = '保存' }: {
  title: string; children: ReactNode; close: () => void; save: () => void; saving: boolean; size?: number; label?: string
}) {
  return <Drawer open title={title} onClose={close} size={`min(100vw, ${size}px)`} rootClassName="edit-drawer"
    footer={<Space><Button onClick={close} disabled={saving}>取消</Button><Button onClick={save} type="primary" loading={saving}>{label}</Button></Space>}>
    {children}
  </Drawer>
}

export function PasswordConfirm({ open, title, description, onCancel, onConfirm, saving }: {
  open: boolean; title: string; description: string; onCancel: () => void; onConfirm: (v: string) => void; saving: boolean
}) {
  const [form] = Form.useForm()
  if (!open) return null
  return <Editor title={title} size={410} close={onCancel} save={form.submit} saving={saving} label="确认">
    <p className="form-note">{description}</p>
    <Form form={form} layout="vertical" onFinish={({ password }) => { onConfirm(password); form.resetFields() }}>
      <Form.Item name="password" label="当前账号密码" rules={[{ required: true, message: '请输入当前密码' }]}><Input.Password autoComplete="current-password" /></Form.Item>
    </Form>
  </Editor>
}
