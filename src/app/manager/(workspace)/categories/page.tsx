'use client'

import { useState } from 'react'
import { Form, Input, Select } from 'antd'
import { CornerDownRight } from 'lucide-react'
import { Actions, Add, ErrorNotice, Records, Status, Thumbnail, Title } from '@/components/admin/Workspace'
import { type Listing, request, useResource } from '@/components/admin/client'
import MediaField from '@/components/admin/Media'
import MultiLangInput, { LanguageFields, RecordForm, requiredZh, SortOrder, useMutate, zh, type Languages } from '@/components/admin/MultiLangInput'

type Group = { id: number; name: Languages; slug: string; order: number; parentId: number | null; image: string; description: Languages; _count: { products: number; children: number } }

export default function Categories() {
  const { data, loading, error, reload } = useResource<Listing<Group>>('/api/categories')
  const mutate = useMutate(reload)
  const [editor, edit] = useState<number>()
  const groups = data?.data || []
  const roots = groups.filter(c => !c.parentId)
  const list = roots.flatMap(root => [root, ...groups.filter(c => c.parentId === root.id)])
  const row = groups.find(c => c.id === editor)
  return <>
    <Title title="产品分类" subtitle="一级分类同时展示在公司介绍页。"><Add onClick={() => edit(0)}>添加分类</Add></Title>
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card table-panel">
      <Records<Group> dataSource={list} loading={loading} pagination={false} scroll={{ x: 713 }} columns={[
        { title: '分类名称', render: (_, g) => <div className="admin-record">
          {g.parentId && <CornerDownRight size={15} color="#8c95a0" style={{ marginLeft: 17 }} />}
          <Thumbnail src={g.image} /><div><b>{zh(g.name)}</b><small>{g.name.en}</small></div></div> },
        { title: '标识', dataIndex: 'slug' },
        { title: '层级', render: (_, g) => <Status tone={g.parentId ? 'muted' : 'blue'}>{g.parentId ? '二级' : '一级'}</Status> },
        { title: '产品数', render: (_, g) => g._count.products + groups.filter(c => c.parentId === g.id).reduce((n,c) => n + c._count.products, 0) },
        { title: '排序', dataIndex: 'order' },
        { title: '操作', align: 'right', render: (_, g) => <Actions edit={() => edit(g.id)}
          remove={g._count.products || g._count.children ? undefined : () => mutate('/api/categories/' + g.id, 'DELETE')} /> },
      ]} />
    </div>
    {editor !== undefined && <RecordForm<Group> title={row ? '编辑分类' : '添加分类'} close={() => edit(undefined)}
      values={row || { order: groups.length }}
      save={async values => { await request('/api/categories' + (row ? '/' + row.id : ''), row ? 'PUT' : 'POST', values); reload() }}>
      <LanguageFields>
        <Form.Item name="name" label="名称" rules={requiredZh}><MultiLangInput /></Form.Item>
        <Form.Item name="slug" label="网址标识" rules={[{ required: true, pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/, message: '使用小写字母、数字和连字符' }]}
          extra="该标识用于分类链接，修改会影响已分享的网址。"><Input placeholder="例如 precision-parts" maxLength={90} /></Form.Item>
        <div className="edit-grid">
          <Form.Item name="parentId" label="上级分类"><Select allowClear disabled={!!row?._count.children} placeholder="作为一级分类"
            options={roots.filter(c => c.id !== row?.id).map(c => ({ value: c.id, label: zh(c.name) }))} /></Form.Item>
          <SortOrder />
        </div>
        <Form.Item name="image" label="分类图片"><MediaField /></Form.Item>
        <Form.Item name="description" label="分类简介"><MultiLangInput rows={3} /></Form.Item>
      </LanguageFields>
    </RecordForm>}
  </>
}
