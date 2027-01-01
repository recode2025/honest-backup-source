'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Descriptions, Drawer, Segmented } from 'antd'
import { Download, Eye, Mail, MessageCircle } from 'lucide-react'
import { fileSize, stamp, useResource } from '@/components/admin/client'
import { Actions, ErrorNotice, Records, Status, Title, Toolbar } from '@/components/admin/Workspace'
import { type Languages, useMutate, zh } from '@/components/admin/MultiLangInput'
import { validLink } from '@/lib/links'

type Inquiry = {
  id: number; name: string; email: string; company: string; wechat: string; message: string; status: 'unread' | 'read' | 'replied'; createdAt: string
  attachments: { id: string; size: number; filename: string }[]; product?: { id: number; name: Languages }; drawingUrl?: string; drawingName?: string
}
const states = { unread: '未读', read: '已读', replied: '已回复' }
function Mark({ status }: Pick<Inquiry, 'status'>) {
  return <Status tone={status === 'unread' ? 'wait' : status === 'read' ? 'muted' : 'live'}>{states[status]}</Status>
}
export default function Inquiries() {
  const params = useSearchParams()
  const { data = [], error, reload, loading } = useResource<Inquiry[]>('/api/inquiries')
  const [id, show] = useState(() => Number(params.get('id')) || 0)
  const [query, search] = useState('')
  const [status, setStatus] = useState('all')
  const mutate = useMutate(reload)
  const current = data.find(item => item.id === id)
  const rows = data.filter(i => (status === 'all' || status === i.status) &&
    [i.company,i.name,i.email,i.wechat,i.message,zh(i.product?.name)].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  function change(row: Inquiry, status: string) {
    return mutate('/api/inquiries/' + row.id, 'PUT', { status })
  }
  function open(row: Inquiry) {
    show(row.id)
    if (row.status === 'unread') void change(row,'read')
  }
  return <>
    <Title title="客户询价" subtitle={'共 ' + data.length + ' 条询价，' + data.filter(i => i.status === 'unread').length + ' 条未读'} />
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card table-panel">
      <Toolbar placeholder="搜索姓名、公司或需求" value={query} onChange={search} reload={reload}>
        <Segmented value={status} onChange={setStatus} options={[{ label: '全部', value: 'all' }, ...Object.entries(states).map(([value,label]) => ({ value,label }))]} />
      </Toolbar>
      <Records<Inquiry> dataSource={rows} loading={loading} locale={{ emptyText: '暂无询价' }} scroll={{ x: 854 }} columns={[
        { title: '联系人', width: 188, render: (_, r) => <button className="admin-record record-button" onClick={() => open(r)}><div><b>{r.name}</b><small>{r.company || r.email || r.wechat}</small></div></button> },
        { title: '需求说明', ellipsis: true, render: (_, r) => <button className="inquiry-link" onClick={() => open(r)}>{r.message}</button> },
        { title: '图纸', width: 76, render: (_, r) => r.attachments.length || (r.drawingUrl ? 1 : '—') },
        { title: '状态', width: 106, render: (_, r) => <Mark status={r.status} /> },
        { title: '提交时间', width: 174, render: (_, r) => stamp(r.createdAt) },
        { title: '操作', align: 'right', width: 122, render: (_, r) => <Actions remove={() => mutate('/api/inquiries/' + r.id, 'DELETE')}
          label="删除询价及全部图纸？" extra={<Button size="small" type="text" icon={<Eye size={16} />} aria-label="查看询价" onClick={() => open(r)} />} /> },
      ]} />
    </div>
    {current && <Drawer title={'客户询价 #' + current.id} open size="min(610px, 100vw)" onClose={() => { show(0); if (params.size) window.history.replaceState(null,'','/manager/inquiries') }}
      extra={<Mark status={current.status} />}>
      <Descriptions column={1} styles={{ label: { minWidth: 80 } }} items={[
        { label: '提交时间', children: stamp(current.createdAt) }, { label: '姓名', children: current.name },
        { label: '公司', children: current.company || '—' }, { label: '邮箱', children: current.email ? <a href={'mailto:' + current.email}>{current.email}</a> : '—' },
        { label: '微信', children: current.wechat || '—' }, { label: '意向产品', children: zh(current.product?.name) || '—' },
      ]} />
      <h3 className="inquiry-heading"><MessageCircle size={17} />需求说明</h3>
      <p className="inquiry-message">{current.message}</p>
      {!!(current.attachments.length || current.drawingUrl) && <h3 className="inquiry-heading"><Download size={17} />图纸附件</h3>}
      {current.attachments.map(file => <a className="drawing-link" key={file.id} href={`/api/inquiries/${id}/attachments/${file.id}`} download={file.filename}>
        <Download size={16} /><span>{file.filename}</span><small>{fileSize(file.size)}</small></a>)}
      {current.drawingUrl && validLink(current.drawingUrl) && <a className="drawing-link" target="_blank" rel="noreferrer" href={current.drawingUrl}>{current.drawingName || '查看原附件'}</a>}
      <div className="inquiry-heading">跟进状态</div>
      <Segmented value={current.status} onChange={v => change(current,v)} options={Object.entries(states).map(([value,label]) => ({ value,label }))} />
      {current.email && <div style={{ marginTop: 35 }}><Button type="primary" icon={<Mail size={17} />} href={'mailto:' + current.email}>在邮件应用中回复</Button></div>}
    </Drawer>}
  </>
}
