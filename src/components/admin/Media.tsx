'use client'

import { useState } from 'react'
import { App, Button, Empty, Input, Modal, Pagination, Select, Skeleton, Upload } from 'antd'
import { ArrowLeft, Check, Copy, Images, Maximize2, Plus, Search, UploadCloud, X } from 'lucide-react'
import Image from 'next/image'
import { failure, fileSize, request, useResource } from './client'
import { ErrorNotice, Status } from './Workspace'
import { validLink } from '@/lib/links'
import './media.css'

type Asset = { id: number; url: string; name: string; width: number; height: number; size: number; folder: string }
const folders: Record<string, string> = { factory: '工厂实景', parts: '零件图', samples: '零件实拍', systems: '设备与装配', brand: '企业形象', uploads: '新上传' }

function AssetPhoto({ url, label = '', big = false }: { url: string; label?: string; big?: boolean }) {
  return <Image src={url} loading="eager" width={big ? 1260 : 320} height={big ? 870 : 220} alt={label} unoptimized={!url.startsWith('/media/')} />
}

export function Library({ choose, selected = [] }: { choose?: (url: string) => void; selected?: string[] }) {
  const { data: assets = [], error, reload, loading } = useResource<Asset[]>('/api/manager/media')
  const { message } = App.useApp()
  const [folder, setFolder] = useState('')
  const [preview, setPreview] = useState<Asset>()
  const [query, setQuery] = useState('')
  const [current, page] = useState(1)
  const [uploading, setUploading] = useState(false)
  const size = choose ? 12 : 20
  const results = assets.filter(item => (!folder || item.folder === folder) && (item.name + ' ' + item.url).toLowerCase().includes(query.trim().toLowerCase()))

  async function upload(file: File) {
    if (file.size > 16 * 1024 * 1024) { message.error('请上传不超过 16 MB 的图片'); return }
    const form = new FormData()
    form.append('file', file)
    setUploading(true)
    try {
      const item = await request<Asset>('/api/manager/media', 'POST', form)
      setQuery(''); setFolder('uploads'); page(1)
      message.success('图片已加入素材库')
      reload()
      choose?.(item.url)
    } catch (err) { message.error(failure(err)) }
    finally { setUploading(false) }
  }

  async function copy(asset: Asset) {
    try { await navigator.clipboard.writeText(new URL(asset.url, window.location.origin).href); message.success('已复制图片地址') }
    catch { window.prompt('复制图片地址', asset.url) }
  }

  return <div className="library">
    <div className="asset-tools">
      <Input allowClear value={query} placeholder="搜索素材或文件名" aria-label="搜索素材" prefix={<Search size={17} />} onChange={e => { setQuery(e.target.value); page(1) }} />
      <Select value={folder} aria-label="素材分类" onChange={val => { setFolder(val); page(1) }}
        options={[{ label: '全部素材', value: '' }, ...Object.entries(folders).map(([value,label]) => ({ value, label }))]} />
      <Upload accept=".jpg,.jpeg,.png,.webp,.avif" showUploadList={false} disabled={uploading}
        beforeUpload={file => { void upload(file); return Upload.LIST_IGNORE }}>
        <Button type="primary" loading={uploading} icon={<UploadCloud size={17} />}>上传图片</Button>
      </Upload>
    </div>
    <ErrorNotice error={error} reload={reload} />
    {loading && !assets.length ? <Skeleton active /> : !results.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无匹配素材" /> :
      <div className={'asset-grid' + (choose ? ' asset-choose' : '')}>
        {results.slice((current - 1) * size, current * size).map(asset => {
          const checked = selected.includes(asset.url)
          return <div key={asset.id} className="asset-item" data-chosen={checked}>
            <button type="button" className="asset-pick" title={asset.name} onClick={() => choose ? choose(asset.url) : setPreview(asset)} aria-pressed={choose ? checked : undefined}>
              <span className="asset-photo" data-folder={asset.folder}><AssetPhoto url={asset.url} />
                {checked && <i><Check size={16} /></i>}</span>
              <b>{asset.name}</b>
              <small>{asset.width} × {asset.height} · {fileSize(asset.size)}</small>
            </button>
            <button type="button" className="asset-view" aria-label={choose ? '预览' : '复制地址'} onClick={() => choose ? setPreview(asset) : copy(asset)}>
              {choose ? <Maximize2 size={15} /> : <Copy size={15} />}
            </button>
          </div>
        })}
      </div>}
    <Pagination align="end" current={current} onChange={page} total={results.length} showSizeChanger={false}
      pageSize={size} showTotal={total => '共 ' + total + ' 张'} responsive showLessItems />
    <Modal title={preview?.name} open={!!preview} width={860} onCancel={() => setPreview(undefined)}
      footer={<Button icon={<Copy size={16} />} onClick={() => preview && copy(preview)}>复制地址</Button>}>
      {preview && <><div className="asset-preview" data-folder={preview.folder}><AssetPhoto url={preview.url} big label={preview.name} /></div>
        <div className="button-row"><Status tone="blue">{folders[preview.folder]}</Status>{preview.width} × {preview.height} · {fileSize(preview.size)}</div></>}
    </Modal>
  </div>
}

export function PickModal({ choose, close, selected }: { choose: (url: string) => void; close: () => void; selected?: string[] }) {
  return <Modal title="从素材库选择" width={990} open onCancel={close} footer={null} rootClassName="picker-modal">
    <Library choose={choose} selected={selected} />
  </Modal>
}

export default function MediaField({ value, onChange, multiple = false, id }: {
  value?: string | string[] | null; onChange?: (value: string | string[]) => void; multiple?: boolean; id?: string
}) {
  const [show, setShow] = useState(false)
  const urls = (Array.isArray(value) ? value : value ? [value] : []).filter(validLink)
  const update = (next: string[]) => onChange?.(multiple ? next : (next[0] || ''))
  return <div className={'media-field' + (multiple ? ' multi-photo' : '')} id={id}>
    {urls.map((url, i) => <div className="field-asset" key={url}>
      <button type="button" aria-label="更换图片" onClick={() => setShow(true)}><AssetPhoto url={url} /></button>
      {multiple && !i && <span>封面</span>}
      <button type="button" aria-label="移除图片" className="remove-image" onClick={() => update(urls.filter(x => x !== url))}><X size={13} /></button>
      {multiple && i > 0 && <button type="button" className="lead-image" aria-label="设为封面" title="设为封面"
        onClick={() => update([url, ...urls.filter(x => x !== url)])}><ArrowLeft size={14} /></button>}
    </div>)}
    {multiple && urls.length < 15 ? <button type="button" onClick={() => setShow(true)} className="add-tile"><Plus size={22} />选择图片</button> :
      !multiple && <Button icon={<Images size={16} />} onClick={() => setShow(true)}>{urls.length ? '更换图片' : '选择图片'}</Button>}
    {show && <PickModal selected={urls} close={() => setShow(false)} choose={url => {
      if (multiple) {
        update(urls.includes(url) ? urls.filter(x => x !== url) : [...urls, url].slice(0,15))
      } else update([url])
      setShow(false)
    }} />}
  </div>
}
