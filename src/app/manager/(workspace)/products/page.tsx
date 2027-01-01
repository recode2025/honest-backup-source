'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Button, Collapse, Form, InputNumber, Select, Segmented, Tooltip } from 'antd'
import { ArrowUpRight } from 'lucide-react'
import { Actions, Add, ErrorNotice, Records, Status, Thumbnail, Title, Toolbar } from '@/components/admin/Workspace'
import { useResource, request, type Listing } from '@/components/admin/client'
import MediaField from '@/components/admin/Media'
import MultiLangInput, { type Languages, DynamicFields, LanguageFields, must, RecordForm, requiredZh, SortOrder, useMutate, zh } from '@/components/admin/MultiLangInput'

type Group = { id: number; name: Languages; parentId: number | null }
type Product = {
  id: number; name: Languages; image: string; images: string[]; price: string | number | null; order: number
  status: string; summary: Languages; description: Languages; categoryRel: Group | null; categoryId: number
  specs: { key: Languages; value: Languages }[]; features: Languages[]
}

export default function Products() {
  const params = useSearchParams()
  const { data, error, reload, loading } = useResource<Listing<Product>>('/api/products?manage=1')
  const groups = useResource<Listing<Group>>('/api/categories')
  const mutate = useMutate(reload)
  const [editor, edit] = useState<number | null>(() => params.has('new') ? 0 : Number(params.get('edit')) || null)
  const [query, search] = useState('')
  const [category, setCategory] = useState<number>()
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(10)
  const [dragged, drag] = useState<number>()
  const rows = data?.data || []
  const cats = groups.data?.data || []
  const row = rows.find(p => p.id === editor)
  const options = cats.map(c => ({ value: c.id, label: (c.parentId ? zh(cats.find(parent => parent.id === c.parentId)?.name) + ' / ' : '') + zh(c.name) }))
  const filtered = rows.filter(p => (!category || p.categoryId === category || p.categoryRel?.parentId === category) &&
    (status === 'all' || (status === 'active') === (p.status === 'active')) &&
    Object.values(p.name).join(' ').toLowerCase().includes(query.trim().toLowerCase()))

  function move(source: number, target: number) {
    if (target < 0 || target >= rows.length || source === target || source < 0) return
    const next = rows.slice()
    next.splice(target, 0, ...next.splice(source, 1))
    const updates = next.flatMap((p, order) => p.order !== order ? [{ id: p.id, order }] : [])
    return mutate('/api/products/reorder', 'POST', { updates })
  }
  function close() {
    edit(null)
    if (params.size) window.history.replaceState(null, '', '/manager/products')
  }
  const canMove = !query && !category && status === 'all'
  return <>
    <Title title="产品管理" subtitle="前四个已上架产品会在首页展示。拖动行或使用箭头调整顺序。">
      <Add onClick={() => edit(0)}>添加产品</Add>
    </Title>
    <ErrorNotice error={error} reload={reload} />
    <ErrorNotice error={groups.error} reload={groups.reload} />
    <section className="admin-card table-panel">
      <Toolbar placeholder="搜索产品名称" value={query} onChange={val => { search(val); setPage(1) }} reload={reload}>
        <Select aria-label="产品分类" allowClear value={category} placeholder="全部分类" options={options} onChange={value => { setCategory(value); setPage(1) }} />
        <Segmented value={status} onChange={value => { setStatus(value); setPage(1) }}
          options={[{ label: '全部', value: 'all' },{ label: '已上架', value: 'active' },{ label: '已下架', value: 'inactive' }]} />
      </Toolbar>
      <Records<Product> loading={loading} dataSource={filtered} scroll={{ x: 865 }} pagination={{
        current: page, pageSize: size, onChange: (n, s) => { setPage(n); setSize(s) }, showSizeChanger: true, showTotal: n => '共 ' + n + ' 个产品',
      }} onRow={p => ({
        draggable: canMove, onDragStart: () => drag(rows.indexOf(p)), onDragOver: event => event.preventDefault(), onDragEnd: () => drag(undefined),
        onDrop: () => { if (dragged !== undefined) void move(dragged, rows.indexOf(p)); drag(undefined) },
      })} columns={[
        { title: '产品', width: '35%', render: (_, p) => <button className="admin-record record-button" onClick={() => edit(p.id)}>
          <Thumbnail src={p.image} /><div><b>{zh(p.name)}</b><small>{p.name.en}</small></div></button> },
        { title: '分类', render: (_, p) => zh(p.categoryRel?.name) || '未分类' },
        { title: '排序', dataIndex: 'order', width: 76 },
        { title: '状态', width: 102, render: (_, p) => p.status === 'active' ? <Status>已上架</Status> : <Status tone="muted">已下架</Status> },
        { title: '操作', align: 'right', width: 207, fixed: 'end', render: (_, p) => {
          const index = rows.indexOf(p)
          return <Actions edit={() => edit(p.id)} remove={() => mutate('/api/products/' + p.id, 'DELETE')} label={'删除「' + zh(p.name) + '」？'}
            up={canMove && index > 0 ? () => move(index,index-1) : undefined} down={canMove && index < rows.length - 1 ? () => move(index,index+1) : undefined}
            extra={p.status === 'active' && <Tooltip title="前台预览"><Button type="text" size="small" aria-label="预览" icon={<ArrowUpRight size={17} />} href={'/zh/products/' + p.id} target="_blank" /></Tooltip>} />
        } },
      ]} />
    </section>
    {(editor === 0 || row) && <RecordForm<Product> width={696} title={row ? '编辑产品' : '添加产品'} close={close}
      values={row ? { ...row, price: row.price == null ? undefined : Number(row.price), images: [...new Set([row.image,...row.images].filter(Boolean))] } :
        { order: rows.length, status: 'active', categoryId: category, images: [] }}
      save={async values => { await request('/api/products' + (row ? '/' + row.id : ''), row ? 'PUT' : 'POST', values); reload() }}>
      <LanguageFields>
        <Form.Item name="name" label="产品名称" rules={requiredZh}><MultiLangInput /></Form.Item>
        <div className="edit-grid">
          <Form.Item name="categoryId" label="产品分类" rules={must}><Select showSearch={{ optionFilterProp: 'label' }} placeholder="选择分类" options={options} /></Form.Item>
          <Form.Item name="status" label="发布状态"><Select options={[{ label: '上架', value: 'active' },{ label: '下架', value: 'inactive' }]} /></Form.Item>
        </div>
        <Form.Item name="images" label="产品图片" extra="首张作为封面，最多 15 张。使用左箭头更换封面。"><MediaField multiple /></Form.Item>
        <Form.Item name="summary" label="产品简介"><MultiLangInput rows={2} /></Form.Item>
        <Form.Item name="description" label="产品详情"><MultiLangInput rows={5} markdown /></Form.Item>
        <div className="edit-grid"><SortOrder /><Form.Item label="内部参考价（元）" name="price"><InputNumber min={0} precision={2} placeholder="选填" /></Form.Item></div>
        <Collapse ghost items={[{ key: 'details', label: '特点与技术参数', forceRender: true, children: <>
          <DynamicFields type="features" /><div style={{ height: 18 }} /><DynamicFields type="specs" />
        </> }]} />
      </LanguageFields>
    </RecordForm>}
  </>
}
