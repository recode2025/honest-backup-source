'use client'

import { useState } from 'react'
import { App, Button } from 'antd'
import { Trash2 } from 'lucide-react'
import { failure, request, stamp, useResource, type Listing } from '@/components/admin/client'
import { ErrorNotice, PasswordConfirm, Records, Status, Title, Toolbar } from '@/components/admin/Workspace'

type Entry = { id: number; action: string; status?: number; method: string; path: string; ip: string; operator: string; createdAt: string }

export default function Logs() {
  const [current, page] = useState(1)
  const [size, setSize] = useState(20)
  const [query, search] = useState('')
  const [open, confirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const { data, error, loading, reload } = useResource<Listing<Entry>>(`/api/logs?current=${current}&pageSize=${size}&q=${encodeURIComponent(query.trim())}`)
  const { message } = App.useApp()
  async function clear(password: string) {
    setSaving(true)
    try {
      await request('/api/logs','DELETE',{ password })
      message.success('已清空历史日志')
      confirm(false); page(1); reload()
    } catch (err) { message.error(failure(err)) }
    finally { setSaving(false) }
  }
  return <>
    <Title title="操作日志" subtitle="记录登录、内容变更、附件下载和数据导出。">
      <Button danger icon={<Trash2 size={15} />} onClick={() => confirm(true)}>清空日志</Button>
    </Title>
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card table-panel">
      <Toolbar placeholder="搜索操作、账号或路径" value={query} onChange={v => { search(v); page(1) }} reload={reload} />
      <Records<Entry> loading={loading} dataSource={data?.data} pagination={{ current, pageSize: size, total: data?.total, showSizeChanger: true,
        showTotal: n => '共 ' + n + ' 条', onChange: (n,s) => { page(n); setSize(s) } }}
        columns={[
          { title: '操作', dataIndex: 'action', width: 171 }, { title: '账号', dataIndex: 'operator', width: 110, ellipsis: true },
          { title: '时间', width: 170, render: (_, e) => stamp(e.createdAt) },{ title: '来源 IP', dataIndex: 'ip', ellipsis: true, width: 137 },
          { title: '请求', ellipsis: true, render: (_, e) => <span className="small-muted">{e.method} {e.path}</span> },
          { title: '结果', width: 110, render: (_, e) => e.status && e.status >= 400 ? <Status tone="bad">失败</Status> : <Status>成功</Status> },
        ]} />
    </div>
    <PasswordConfirm open={open} title="清空历史日志" description="此操作将永久删除全部历史记录。系统会保留本次清空操作的记录。" onCancel={() => confirm(false)} onConfirm={clear} saving={saving} />
  </>
}
