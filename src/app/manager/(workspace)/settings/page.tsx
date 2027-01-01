'use client'

import { useState } from 'react'
import { Alert, App, Button, Collapse, Form, Input, Select, Skeleton, Tabs } from 'antd'
import { Database, Download, ExternalLink, Save } from 'lucide-react'
import { ErrorNotice, PasswordConfirm, Title } from '@/components/admin/Workspace'
import { failure, request, useResource } from '@/components/admin/client'
import MultiLangInput, { languages, LanguageFields, must, requiredZh } from '@/components/admin/MultiLangInput'
import MediaField from '@/components/admin/Media'

type Config = Record<string,string>
const sections = [
  { key: 'brand', label: '基本信息' }, { key: 'contact', label: '联系方式' }, { key: 'photos', label: '页面图片' },
  { key: 'factory', label: '工厂实景' }, { key: 'company', label: '公司介绍' }, { key: 'mail', label: '询价通知' },
  { key: 'storage', label: '图片存储' }, { key: 'backup', label: '数据备份' },
]
const multiple = ['title','companyName','description','contactAddress','copyright','home_factory_title','home_factory_desc',
  'about_intro_title','about_intro_desc_1','about_intro_desc_2','about_stat_source',
  ...[1,2,3,4].flatMap(i => ['capItem' + i,'capDesc' + i,'about_stat_' + i + '_label'])]
const photos = [
  ['hero_products_bg','产品中心'],['hero_capabilities_bg','制造能力'],['hero_about_bg','关于我们'],
  ['hero_news_bg','企业动态'],['hero_contact_bg','联系我们'],['home_factory_image','首页工厂介绍'],
]

function Backup() {
  const [open, set] = useState(false)
  const [saving, loading] = useState(false)
  const { message } = App.useApp()
  async function download(password: string) {
    loading(true)
    try {
      const res = await fetch('/api/manager/database/export', { method: 'POST', body: JSON.stringify({ password }), headers: { 'Content-Type': 'application/json' } })
      if (!res.ok) throw new Error((await res.json()).error)
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url; a.download = 'honest-' + new Date().toISOString().slice(0,10) + '.sql'
      a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); set(false)
      message.success('备份已生成')
    } catch (err) { message.error(failure(err)) }
    finally { loading(false) }
  }
  return <div>
    <h2><Database size={21} /> 数据库备份</h2>
    <p className="form-note">导出 PostgreSQL 数据表和内容。备份包含客户图纸、账号与服务配置，请妥善保管。网站图片需要单独备份。</p>
    <Button type="primary" icon={<Download size={16} />} onClick={() => set(true)}>导出 SQL 文件</Button>
    <PasswordConfirm open={open} onCancel={() => set(false)} title="确认导出" description="请再次验证账号密码。" onConfirm={download} saving={saving} />
  </div>
}

function Conversion() {
  const { modal, message } = App.useApp()
  const [checking, set] = useState(false)
  async function check() {
    set(true)
    try {
      const { updatesFound } = await request<{ updatesFound: number }>('/api/manager/convert-urls','POST',{ dryRun: true })
      if (!updatesFound) { message.info('没有需要转换的图片地址'); return }
      modal.confirm({ title: '转换 ' + updatesFound + ' 条站点图片地址？', content: '请确认存储桶支持公开读取。转换后将使用已保存的 OSS 域名。', okText: '转换',
        onOk: async () => {
          await request('/api/manager/convert-urls','POST',{ dryRun: false })
          window.location.reload()
        } })
    } catch (err) { message.error(failure(err)) }
    finally { set(false) }
  }
  return <Button onClick={check} loading={checking}>检查旧图片地址</Button>
}

function Fields({ group }: { group: string }) {
  switch (group) {
    case 'brand': return <>
      <LanguageFields>
        <Form.Item name="title" label="品牌名称" rules={requiredZh}><MultiLangInput /></Form.Item>
        <Form.Item name="companyName" label="公司全称" rules={requiredZh}><MultiLangInput /></Form.Item>
        <Form.Item name="description" label="网站描述"><MultiLangInput rows={3} /></Form.Item>
        <Form.Item name="copyright" label="版权文字"><MultiLangInput placeholder="默认显示当前年份和公司全称" /></Form.Item>
      </LanguageFields>
      <Form.Item label="品牌标志" name="logo"><MediaField /></Form.Item>
      <div className="edit-grid">
        <Form.Item label="官网地址" name="siteUrl" rules={[{ required: true, type: 'url', message: '请填写完整网址' }]}><Input /></Form.Item>
        <Form.Item label="备案号" name="icp"><Input /></Form.Item>
        <Form.Item label="主题色" name="theme_primary_color" rules={[{ pattern: /^#[0-9a-f]{6}$/i, message: '请填写六位十六进制色值' }]}>
          <Input placeholder="#0071e3" maxLength={7} /></Form.Item>
        <Form.Item label="公司介绍 PDF 地址" name="profileUrl"><Input placeholder="/media/honest-2024.pdf" /></Form.Item>
      </div>
    </>
    case 'contact': return <>
      <div className="edit-grid">
        <Form.Item label="电话" name="phone"><Input /></Form.Item>
        <Form.Item label="邮箱" name="email" rules={[{ type: 'email', message: '请输入有效的邮箱' }]}><Input /></Form.Item>
      </div>
      <LanguageFields><Form.Item label="地址" name="contactAddress"><MultiLangInput rows={2} /></Form.Item></LanguageFields>
      <Form.Item label="微信号" name="wechat"><Input /></Form.Item>
      <Form.Item label="微信二维码" name="wechatQr"><MediaField /></Form.Item>
    </>
    case 'photos': return <>
      <p className="form-note">各页面顶部的横幅建议选择横向照片，主体靠右。首页主图在“首页轮播”中维护。</p>
      <div className="edit-grid">{photos.map(([key,label]) => <Form.Item key={key} name={key} label={label}><MediaField /></Form.Item>)}</div>
    </>
    case 'factory': return <LanguageFields>
      <Form.Item name="home_factory_title" label="首页板块标题"><MultiLangInput /></Form.Item>
      <Form.Item name="home_factory_desc" label="首页板块介绍"><MultiLangInput rows={3} /></Form.Item>
      <p className="form-note">以下四组图文会同时用于制造能力介绍和全屏实景浏览。</p>
      <Collapse defaultActiveKey={['1']} items={[1,2,3,4].map(i => ({ key: String(i), label: '场景 0' + i, forceRender: true, children: <>
        <Form.Item name={'home_capability_image_' + i} label="现场照片"><MediaField /></Form.Item>
        <Form.Item name={'capItem' + i} label="场景名称"><MultiLangInput /></Form.Item>
        <Form.Item name={'capDesc' + i} label="场景介绍"><MultiLangInput rows={3} /></Form.Item>
      </> }))} />
    </LanguageFields>
    case 'company': return <LanguageFields>
      <Form.Item name="about_intro_title" label="简介标题"><MultiLangInput /></Form.Item>
      <Form.Item name="about_intro_desc_1" label="简介第一段"><MultiLangInput rows={3} /></Form.Item>
      <Form.Item name="about_intro_desc_2" label="简介第二段"><MultiLangInput rows={3} /></Form.Item>
      {[1,2,3,4].map(i => <div key={i} className="edit-grid">
        <Form.Item name={'about_stat_' + i + '_label'} label={'指标 ' + i} rules={requiredZh}><MultiLangInput /></Form.Item>
        <Form.Item name={'about_stat_' + i} label="数值" rules={must}><Input maxLength={24} /></Form.Item>
      </div>)}
      <Form.Item name="about_stat_source" label="数据来源"><MultiLangInput /></Form.Item>
    </LanguageFields>
    case 'mail': return <>
      <Alert type="info" showIcon title="询价会直接存入后台。填写 SMTP 配置后才会发送通知，邮件中不会附带客户图纸。" />
      <div className="edit-grid">
        <Form.Item name="smtp_host" label="SMTP 服务器"><Input /></Form.Item>
        <Form.Item name="smtp_port" label="端口"><Input inputMode="numeric" placeholder="465 或 587" /></Form.Item>
        <Form.Item name="smtp_user" label="用户名"><Input autoComplete="off" /></Form.Item>
        <Form.Item name="smtp_pass" label="授权码或密码"><Input.Password autoComplete="new-password" /></Form.Item>
        <Form.Item name="smtp_from" label="发件邮箱"><Input /></Form.Item>
        <Form.Item name="smtp_to" label="接收通知邮箱"><Input /></Form.Item>
      </div>
    </>
    case 'storage': return <>
      <p className="form-note">此设置影响随后上传的图片。已有素材沿用原地址。</p>
      <Form.Item name="storage_provider" label="存储方式"><Select options={[{ value: 'local', label: '本地存储' },{ value: 'oss', label: '阿里云 OSS' }]} /></Form.Item>
      <Form.Item noStyle shouldUpdate={(a,b) => a.storage_provider !== b.storage_provider}>
        {({ getFieldValue }) => getFieldValue('storage_provider') === 'oss' && <>
          <div className="edit-grid">
            <Form.Item name="oss_access_key_id" label="AccessKey ID" rules={must}><Input autoComplete="off" /></Form.Item>
            <Form.Item name="oss_access_key_secret" label="AccessKey Secret" rules={must}><Input.Password autoComplete="new-password" /></Form.Item>
            <Form.Item name="oss_bucket" label="Bucket" rules={must}><Input /></Form.Item>
            <Form.Item name="oss_region" label="Region" rules={must}><Input placeholder="oss-cn-beijing" /></Form.Item>
            <Form.Item name="oss_domain" label="自定义域名"><Input placeholder="https://..." /></Form.Item>
            <Form.Item name="oss_access_mode" label="访问方式"><Select options={[{ label: '直接访问', value: 'direct' },{ label: '通过服务器代理', value: 'proxy' }]} /></Form.Item>
          </div>
          <Conversion />
        </>}
      </Form.Item>
    </>
  }
}

export default function Settings() {
  const { data, error, reload } = useResource<Config>('/api/config?scope=admin')
  const [active, setActive] = useState('brand')
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()
  const { message, modal } = App.useApp()
  const [version, setVersion] = useState(0)
  const initial = Object.fromEntries(Object.entries(data || {}).map(([key,value]) => [key, multiple.includes(key) ? languages(value) : value]))
  function change(key: string) {
    const next = () => { form.resetFields(); setActive(key) }
    if (active !== 'backup' && form.isFieldsTouched()) modal.confirm({ title: '放弃本页未保存的修改？', okText: '放弃修改', cancelText: '继续编辑', onOk: next })
    else next()
  }
  async function save(values: Record<string,unknown>) {
    setSaving(true)
    try {
      const body = Object.fromEntries(Object.entries(values).map(([key,v]) => [key, v == null ? '' : typeof v === 'string' ? v : JSON.stringify(v)]))
      const saved = await request<Config>('/api/config','POST',body)
      for (const key of ['smtp_pass', 'oss_access_key_secret']) if (key in body) form.setFieldValue(key,saved[key])
      form.setFields(Object.keys(body).map(name => ({ name, touched: false })))
      message.success('网站设置已保存')
      reload()
      setVersion(n => n + 1)
    } catch (err) { message.error(failure(err)) }
    finally { setSaving(false) }
  }
  return <>
    <Title title="网站设置" subtitle="管理品牌、公司信息和站点服务。"><Button href="/zh" target="_blank" icon={<ExternalLink size={16} />}>查看官网</Button></Title>
    <ErrorNotice error={error} reload={reload} />
    {data ? <section className="admin-card settings-panel">
      <Tabs activeKey={active} items={sections} onChange={change} />
      <div className="settings-body">{active === 'backup' ? <Backup /> :
        <Form key={active + version} form={form} initialValues={initial} preserve={false} layout="vertical" requiredMark={false}
          onFinish={save} scrollToFirstError={{ focus: true }} disabled={saving}>
          <Fields group={active} />
          <div className="save-settings"><Button type="primary" htmlType="submit" loading={saving} icon={<Save size={16} />}>保存设置</Button></div>
        </Form>}
      </div>
    </section> : !error && <Skeleton active />}
  </>
}
