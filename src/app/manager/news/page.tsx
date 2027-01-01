'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, DatePicker, Form, Input, Select } from 'antd'
import { ArrowUpRight } from 'lucide-react'
import dayjs from 'dayjs'
import { Actions, Add, ErrorNotice, Records, Status, Thumbnail, Title, Toolbar } from '@/components/admin/Workspace'
import { type Listing, request, useResource } from '@/components/admin/client'
import MediaField from '@/components/admin/Media'
import MultiLangInput, { LanguageFields, RecordForm, requiredZh, type Languages, must, useMutate, zh } from '@/components/admin/MultiLangInput'

type Story = { id: number; date: string; status: string; title: Languages; content: Languages; image: string; author: string; summary: Languages }

export default function News() {
  const params = useSearchParams()
  const { data, loading, error, reload } = useResource<Listing<Story>>('/api/news?manage=1')
  const stories = data?.data || []
  const [query, search] = useState('')
  const [editor, edit] = useState<number | undefined>(() => params.has('new') ? 0 : undefined)
  const mutate = useMutate(reload)
  const row = stories.find(n => n.id === editor)
  const today = dayjs().format('YYYY-MM-DD')
  return <>
    <Title title="企业动态" subtitle="草稿仅后台可见，未来日期的文章到期后自动展示。"><Add onClick={() => edit(0)}>新增动态</Add></Title>
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card table-panel">
      <Toolbar placeholder="搜索标题或作者" value={query} onChange={search} reload={reload} />
      <Records<Story> dataSource={stories.filter(s => (Object.values(s.title).join(' ') + s.author).toLowerCase().includes(query.toLowerCase().trim()))} loading={loading}
        columns={[
          { title: '标题', width: '45%', render: (_, s) => <button className="admin-record record-button" onClick={() => edit(s.id)}>
            <Thumbnail src={s.image} cover /><div><b>{zh(s.title)}</b><small>{s.title.en}</small></div></button> },
          { title: '作者', dataIndex: 'author' },
          { title: '发布日期', render: (_, s) => s.date.slice(0, 10) },
          { title: '状态', render: (_, s) => s.status !== 'published' ? <Status tone="muted">草稿</Status> :
            s.date.slice(0,10) > today ? <Status tone="wait">待发布</Status> : <Status>已发布</Status> },
          { title: '操作', align: 'right', render: (_, s) => <Actions edit={() => edit(s.id)} remove={() => mutate('/api/news/' + s.id, 'DELETE')}
            extra={s.status === 'published' && s.date.slice(0,10) <= today && <Button size="small" type="text" aria-label="预览" icon={<ArrowUpRight size={16} />} href={'/zh/news/' + s.id} target="_blank" />} /> },
        ]} />
    </div>
    {editor !== undefined && <RecordForm<Story> width={750} title={row ? '编辑动态' : '新增动态'}
      close={() => { edit(undefined); if (params.size) window.history.replaceState(null,'','/manager/news') }}
      values={row ? { ...row, date: row.date.slice(0,10) } : { author: 'HONEST', status: 'draft', date: today }}
      save={async values => { await request('/api/news' + (row ? '/' + row.id : ''), row ? 'PUT' : 'POST', values); reload() }}>
      <LanguageFields>
        <Form.Item label="文章标题" name="title" rules={requiredZh}><MultiLangInput /></Form.Item>
        <Form.Item label="封面" name="image"><MediaField /></Form.Item>
        <Form.Item label="摘要" name="summary"><MultiLangInput rows={2} /></Form.Item>
        <Form.Item label="正文" name="content" rules={requiredZh}><MultiLangInput rows={8} markdown /></Form.Item>
        <div className="edit-grid">
          <Form.Item label="作者" name="author" rules={must}><Input maxLength={80} /></Form.Item>
          <Form.Item label="发布日期" name="date" rules={must} getValueProps={s => ({ value: s ? dayjs(s) : null })} normalize={v => v?.format('YYYY-MM-DD')}>
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
        </div>
        <Form.Item label="发布状态" name="status"><Select options={[{ label: '草稿', value: 'draft' }, { label: '发布', value: 'published' }]} /></Form.Item>
      </LanguageFields>
    </RecordForm>}
  </>
}
