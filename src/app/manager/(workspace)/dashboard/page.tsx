'use client'

import Link from 'next/link'
import { ArrowUpRight, Box, ChevronRight, Eye, FilePlus2, GalleryHorizontal, Images, Mail, MailOpen, Newspaper, Plus } from 'lucide-react'
import { Button, Skeleton, Tooltip } from 'antd'
import { motion } from 'motion/react'
import { useResource, stamp } from '@/components/admin/client'
import { ErrorNotice, Status, Thumbnail, Title } from '@/components/admin/Workspace'
import { getLocalizedContent } from '@/utils/locale'
import { useOperator } from '../AdminClientLayout'
import './dashboard.css'

type Stats = {
  todayViews: number; onlineUsers: number; totalViews: number; productCount: number; newsCount: number; unread: number; inquiryCount: number; assets: number
  dailyStats: { date: string; count: number }[]
  recentInquiries: { id: number; name: string; company: string; status: string; createdAt: string }[]
  recentProducts: { id: number; name: unknown; image: string; status: string }[]
}
const shortcuts = [
  { name: '添加产品', href: 'products?new=1', Icon: Plus },
  { name: '发布动态', href: 'news?new=1', Icon: FilePlus2 },
  { name: '编辑轮播', href: 'slides', Icon: GalleryHorizontal },
  { name: '浏览素材', href: 'media', Icon: Images },
]

export default function Dashboard() {
  const { data, error, reload } = useResource<Stats>('/api/manager/dashboard/stats')
  const operator = useOperator()
  if (error) return <ErrorNotice error={error} reload={reload} />
  if (!data) return <Skeleton active paragraph={{ rows: 9 }} />
  const peak = Math.max(1, ...data.dailyStats.map(r => r.count))
  const total = data.dailyStats.reduce((n, row) => n + row.count, 0)
  const overview = [
    { name: '今日浏览', count: data.todayViews, note: '累计 ' + data.totalViews + ' 次', Icon: Eye, href: '#visits' },
    { name: '待处理询价', count: data.unread, note: '共 ' + data.inquiryCount + ' 条询价', Icon: Mail, href: '/manager/inquiries' },
    { name: '已上架产品', count: data.productCount, note: '管理产品', Icon: Box, href: '/manager/products' },
    { name: '已发布动态', count: data.newsCount, note: '管理动态', Icon: Newspaper, href: '/manager/news' },
  ]

  return <div className="dashboard">
    <Title title={'你好，' + operator?.username} subtitle={new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())}>
      <Button icon={<ArrowUpRight size={17} />} href="/zh" target="_blank">预览网站</Button>
    </Title>
    <div className="stats-row">{overview.map(({ name, count, note, Icon, href }, i) =>
      <Link href={href} key={name} prefetch={false} className={'admin-card metric metric-' + i}>
        <div><span>{name}</span><i><Icon size={20} strokeWidth={1.8} /></i></div>
        <strong>{count.toLocaleString()}</strong><small>{note}{i > 1 && <ChevronRight size={13} />}</small>
      </Link>)}</div>
    <div className="dash-pair">
      <section id="visits" className="admin-card dash-panel">
        <div className="box-heading"><h2>访问趋势</h2><span>近 7 天</span></div>
        <div className="chart-sub"><b>{total.toLocaleString()}</b> 次浏览 <span>近 5 分钟访问 IP　{data.onlineUsers}</span></div>
        <div className="chart" aria-label="过去七天浏览量">{data.dailyStats.map(({ date, count }) =>
          <Tooltip title={date + ' · ' + count + ' 次浏览'} key={date}>
            <div className="bar-col" tabIndex={0} aria-label={date + ' ' + count + ' 次浏览'}>
              <motion.div className="bar" initial={{ scaleY: .1 }} animate={{ scaleY: 1 }} transition={{ duration: .46 }}
                style={{ height: Math.max(1.5, count / peak * 85) + '%' }} />
              <span>{date.slice(5).replace('-', '/')}</span>
            </div>
          </Tooltip>)}</div>
      </section>
      <section className="quick-panel admin-card">
        <div className="box-heading"><h2>快捷操作</h2><Link href="/manager/media">{data.assets} 张素材 <ChevronRight size={15} /></Link></div>
        <div className="quick-grid">{shortcuts.map(({ name, Icon, href }) =>
          <Link key={name} href={'/manager/' + href} prefetch={false}><Icon size={22} strokeWidth={1.7} /><span>{name}</span></Link>)}</div>
      </section>
    </div>
    <div className="dash-pair">
      <section className="admin-card dash-panel">
        <div className="box-heading"><h2>最新询价</h2><Link href="/manager/inquiries">全部询价 <ChevronRight size={15} /></Link></div>
        {data.recentInquiries.length === 0 ? <div className="inbox-zero"><MailOpen size={32} strokeWidth={1.35} /><strong>暂无询价</strong><span>客户提交的项目需求会显示在这里</span></div> :
          data.recentInquiries.map(r => <Link key={r.id} href={'/manager/inquiries?id=' + r.id} className="dash-list">
            <b>{r.company || r.name}</b><span>{stamp(r.createdAt).slice(5)}</span>
            <Status tone={r.status === 'unread' ? 'wait' : 'muted'}>{r.status === 'unread' ? '未读' : r.status === 'read' ? '已读' : '已回复'}</Status>
          </Link>)}
      </section>
      <section className="admin-card dash-panel">
        <div className="box-heading"><h2>近期更新</h2><Link href="/manager/products">全部产品 <ChevronRight size={15} /></Link></div>
        {data.recentProducts.map(product => <Link key={product.id} href={'/manager/products?edit=' + product.id} className="dash-list">
          <Thumbnail src={product.image} /><b>{getLocalizedContent(product.name,'zh')}</b><ChevronRight size={16} />
        </Link>)}
        {!data.recentProducts.length && <p className="form-note">暂无产品</p>}
      </section>
    </div>
  </div>
}
