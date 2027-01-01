'use client'

import { useState } from 'react'
import { Form, Input, Select, Avatar, Alert } from 'antd'
import { useResource, request, stamp, type Listing } from '@/components/admin/client'
import { Actions, Add, ErrorNotice, Records, Status, Title } from '@/components/admin/Workspace'
import { RecordForm, must, useMutate } from '@/components/admin/MultiLangInput'
import { useOperator } from '../AdminClientLayout'

type User = { id: number; username: string; role: 'ADMIN' | 'EDITOR'; password?: string; createdAt: string; updatedAt: string }

export default function Users() {
  const operator = useOperator()
  const { data, error, loading, reload } = useResource<Listing<User>>('/api/users')
  const [id, edit] = useState<number>()
  const row = data?.data.find(item => item.id === id)
  const mutate = useMutate(reload)
  return <>
    <Title title="账号权限" subtitle="管理员可管理全站，产品编辑仅能维护产品和图片素材。"><Add onClick={() => edit(0)}>新增账号</Add></Title>
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card table-panel">
      <Records<User> dataSource={data?.data} loading={loading} scroll={{ x: 696 }} columns={[
        { title: '账号', render: (_, u) => <div className="admin-record"><Avatar style={{ backgroundColor: '#1677db' }}>{u.username[0].toUpperCase()}</Avatar><b>{u.username}</b>{operator?.id === u.id && <Status tone="muted">当前</Status>}</div> },
        { title: '角色', render: (_, u) => u.role === 'ADMIN' ? <Status tone="blue">管理员</Status> : <Status>产品编辑</Status> },
        { title: '创建时间', render: (_, u) => stamp(u.createdAt) },
        { title: '最近修改', render: (_, u) => stamp(u.updatedAt) },
        { title: '操作', width: 115, align: 'right', render: (_, u) => <Actions edit={() => edit(u.id)}
          remove={u.id === operator?.id ? undefined : () => mutate('/api/users/' + u.id,'DELETE')} label={'删除账号「' + u.username + '」？'} /> },
      ]} />
    </div>
    {id !== undefined && <RecordForm<User> title={row ? '编辑账号' : '新增账号'} values={row || { role: 'EDITOR' }} close={() => edit(undefined)} width={490}
      save={async values => {
        await request('/api/users' + (row ? '/' + row.id : ''),row ? 'PUT' : 'POST',values)
        if (row?.id === operator?.id && row) window.location.replace('/manager/login')
        else reload()
      }}>
      <Form.Item label="账号" name="username" rules={[{ required: true, pattern: /^[\p{L}\p{N}_.@-]{2,64}$/u, message: '请输入 2 至 64 位账号，可包含字母、数字、下划线、点或短横线' }]}>
        <Input autoComplete="off" maxLength={64} /></Form.Item>
      <Form.Item name="role" label="角色" rules={must}>
        <Select disabled={!!row && row.id === operator?.id} options={[{ label: '产品编辑', value: 'EDITOR' },{ label: '管理员', value: 'ADMIN' }]} />
      </Form.Item>
      <Form.Item label={row ? '新密码' : '初始密码'} name="password" rules={[{ required: !row, message: '请输入初始密码' }]}
        extra="12 至 64 位，包含大小写字母、数字和特殊字符">
        <Input.Password placeholder={row ? '留空可保留当前密码' : ''} maxLength={64} autoComplete="new-password" />
      </Form.Item>
      {row && <Alert type="info" showIcon title="保存后，此账号需要重新登录。" />}
    </RecordForm>}
  </>
}
