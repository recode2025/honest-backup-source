'use client'

import { useState } from 'react'
import { App, Form, Input, Tooltip } from 'antd'
import { useResource, request } from '@/components/admin/client'
import { Actions, Add, ErrorNotice, Records, Title } from '@/components/admin/Workspace'
import MultiLangInput, { LanguageFields, linkRules, RecordForm, requiredZh, type Languages, useMutate, zh } from '@/components/admin/MultiLangInput'
import { NavIcon, navIcons } from '@/components/site/NavIcon'
import { defaultIcon } from '@/lib/nav-icons'

type Item = { id: string; label: Languages; href: string; icon?: string }

function Icons({ value, onChange }: { value?: string; onChange?: (v: string) => void }) {
  return <div className="icon-choices">{Object.entries(navIcons).map(([name, { label, component: Icon }]) =>
    <Tooltip key={name} title={label}><button type="button" aria-label={label} aria-pressed={name === value} onClick={() => onChange?.(name)}>
      <Icon size={21} strokeWidth={1.75} /><span>{label}</span></button></Tooltip>)}</div>
}

export default function NavbarPage() {
  const { data: items = [], reload, error, loading } = useResource<Item[]>('/api/navbar')
  const mutate = useMutate(reload)
  const [index, set] = useState<number>()
  const { message } = App.useApp()
  const row = index !== undefined ? items[index] : undefined
  function update(next: Item[]) {
    if (!next.length) { message.warning('至少保留一项导航'); return }
    return mutate('/api/navbar', 'POST', next)
  }
  function move(from: number, to: number) {
    const next = items.slice()
    next.splice(to,0,...next.splice(from,1))
    return update(next)
  }

  return <>
    <Title title="导航菜单" subtitle="调整导航顺序、图标和三语名称。联系入口会单独显示在导航栏右侧。">
      <Add onClick={() => set(-1)}>添加导航</Add>
    </Title>
    <ErrorNotice error={error} reload={reload} />
    <div className="admin-card nav-demo">
      {items.map(item => <button type="button" key={item.id} onClick={() => set(items.indexOf(item))}>
        <NavIcon name={item.icon} href={item.href} />{zh(item.label)}</button>)}
    </div>
    <div className="admin-card table-panel">
      <Records<Item> loading={loading} dataSource={items} pagination={false} scroll={{ x: 690 }} columns={[
        { title: '导航项', render: (_, item) => <div className="admin-record"><span className="admin-nav-icon"><NavIcon name={item.icon} href={item.href} /></span><b>{zh(item.label)}</b></div> },
        { title: '英文', render: (_, item) => item.label.en || '—' },
        { title: '日文', render: (_, item) => item.label.ja || '—' },
        { title: '链接', dataIndex: 'href', ellipsis: true },
        { title: '操作', align: 'right', width: 174, render: (_, item, i) => <Actions edit={() => set(i)} up={i ? () => move(i,i-1) : undefined}
          down={i < items.length-1 ? () => move(i,i+1) : undefined} remove={() => update(items.filter(n => n.id !== item.id))} label="从导航栏移除此项？" /> },
      ]} />
    </div>
    {index !== undefined && <RecordForm<Item> title={row ? '编辑导航' : '添加导航'} close={() => set(undefined)}
      values={row ? { ...row, icon: row.icon || defaultIcon[row.href] || 'LinkOutlined' } : { icon: 'LinkOutlined' }}
      save={async value => {
        const next = items.slice()
        if (row) next[index] = value
        else next.push(value)
        await request('/api/navbar','POST', next)
        reload()
      }}>
      <LanguageFields><Form.Item name="label" label="导航名称" rules={requiredZh}><MultiLangInput max={50} /></Form.Item></LanguageFields>
      <Form.Item name="href" label="链接地址" rules={linkRules} extra="站内链接会自动适配语言，例如 /products。外部链接请填写完整网址。"><Input maxLength={600} /></Form.Item>
      <Form.Item name="icon" label="导航图标"><Icons /></Form.Item>
    </RecordForm>}
  </>
}
