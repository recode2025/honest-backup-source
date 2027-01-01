'use client'

import { useState } from 'react'
import { Button, Form, Input, Skeleton, Switch, Empty } from 'antd'
import { ArrowRight, Pencil, Plus } from 'lucide-react'
import { useResource, request } from '@/components/admin/client'
import { Actions, ErrorNotice, Status, Title } from '@/components/admin/Workspace'
import MultiLangInput, { LanguageFields, linkRules, must, RecordForm, requiredZh, type Languages, SortOrder, useMutate, zh } from '@/components/admin/MultiLangInput'
import MediaField from '@/components/admin/Media'
import Photo from '@/components/site/Photo'

type Slide = { id: number; title: Languages; eyebrow: string; description: Languages; action: Languages; href: string; order: number; enabled: boolean; image: string }
const endpoint = '/api/manager/slides'
export default function SlidesPage() {
  const { data = [], reload, loading, error } = useResource<Slide[]>(endpoint)
  const [editor, edit] = useState<number>()
  const row = data.find(s => s.id === editor)
  const mutate = useMutate(reload)
  return <>
    <Title title="首页轮播" subtitle="按照排序值从小到大展示。最多启用 6 张，首张同时展示工厂实景入口。">
      <Button href="/zh" target="_blank">预览官网</Button>
      <Button type="primary" icon={<Plus size={17} />} onClick={() => edit(0)}>添加轮播</Button>
    </Title>
    <ErrorNotice error={error} reload={reload} />
    {loading && !data.length ? <Skeleton active /> : data.length === 0 ? <Empty /> :
      <div className="slides-list">{data.map((slide,index) =>
        <div key={slide.id} className="admin-card slide-card">
          <button type="button" className="slide-demo" onClick={() => edit(slide.id)}>
            <Photo priority={index === 0} src={slide.image} alt="" sizes="(max-width: 768px) 90vw, 43vw" />
            <span>{slide.eyebrow}</span><b>{zh(slide.title)}</b><i>{zh(slide.action)} <ArrowRight size={15} /></i>
          </button>
          <div className="slide-details">
            <div className="box-heading"><Status tone={slide.enabled ? 'live' : 'muted'}>{slide.enabled ? '展示中' : '未启用'}</Status><span>排序 {slide.order}</span></div>
            <h2>{zh(slide.title)}</h2><p>{zh(slide.description)}</p>
            <div className="slide-footer">
              <Switch checked={slide.enabled} aria-label="启用轮播" onChange={enabled => mutate(endpoint, 'POST', { ...slide, enabled })} />
              <Button icon={<Pencil size={15} />} type="text" onClick={() => edit(slide.id)}>编辑</Button>
              <Actions remove={() => mutate(endpoint, 'DELETE', { id: slide.id })} label="删除该轮播图？" />
            </div>
          </div>
        </div>)}</div>}
    {editor !== undefined && <RecordForm<Slide> title={row ? '编辑轮播' : '添加轮播'} close={() => edit(undefined)}
      values={row || { enabled: true, order: data.length, eyebrow: 'HONEST INDUSTRIES', href: '/products' }}
      save={async values => { await request(endpoint,'POST', { ...values, id: row?.id }); reload() }}>
      <LanguageFields>
        <Form.Item name="image" label="主图" rules={must} extra="建议使用横向照片，主体位于画面右侧。"><MediaField /></Form.Item>
        <Form.Item name="eyebrow" label="英文小标题" rules={must}><Input maxLength={64} /></Form.Item>
        <Form.Item name="title" label="标题" rules={requiredZh}><MultiLangInput max={80} /></Form.Item>
        <Form.Item name="description" label="说明" rules={requiredZh}><MultiLangInput rows={3} max={600} /></Form.Item>
        <div className="edit-grid">
          <Form.Item name="action" label="按钮文字" rules={requiredZh}><MultiLangInput max={50} /></Form.Item>
          <Form.Item name="href" label="按钮链接" rules={linkRules}><Input /></Form.Item>
          <SortOrder />
          <Form.Item label="启用轮播" name="enabled" valuePropName="checked"><Switch /></Form.Item>
        </div>
      </LanguageFields>
    </RecordForm>}
  </>
}
