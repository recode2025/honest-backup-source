'use client';

import { useEffect, useState } from 'react';
import { PageContainer, ProCard } from '@ant-design/pro-components';
import { Statistic, Button, message, Form, Input, List, Tag } from 'antd';
import { ReloadOutlined, SendOutlined, MailOutlined } from '@ant-design/icons';
import { useTranslations } from 'next-intl';

export default function AdminDashboard() {
  const t = useTranslations('Admin');
  const [stats, setStats] = useState({ 
    onlineUsers: 0, 
    todayViews: 0, 
    totalViews: 0, 
    productCount: 0,
    newsCount: 0,
    inquiryCount: 0,
    dailyStats: [],
    recentInquiries: [] as any[]
  });
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  
  const fetchStats = async (background = false) => {
    if (!background) setLoading(true);
    try {
      const res = await fetch('/api/manager/dashboard/stats');
      const data = await res.json();
      setStats(data);
    } catch (e) {
      console.error(e);
    } finally {
      if (!background) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Fetch config to pre-fill token
    fetch('/api/config').then(res => res.json()).then(config => {
      if (config.baidu_push_token) {
        form.setFieldsValue({ baiduToken: config.baidu_push_token });
      }
    }).catch(console.error);

    const interval = setInterval(() => fetchStats(true), 5000);
    return () => clearInterval(interval);
  }, [form]);

  // SEO Push logic
  const [pushLoading, setPushLoading] = useState(false);
  const handlePush = async (values: { baiduToken?: string; urls?: string }) => {
    setPushLoading(true);
    try {
      // Auto-save token
      if (values.baiduToken) {
         await fetch('/api/config', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({ baidu_push_token: values.baiduToken })
         }).catch(console.error);
      }

      const res = await fetch('/api/seo/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      if (data.success) {
        message.success(t('pushSuccess'));
      } else {
        message.error(data.message || t('pushFailed'));
      }
    } catch (error) {
      console.error(error);
      message.error(t('pushError'));
    } finally {
      setPushLoading(false);
    }
  };

  const handleRefresh = async () => {
    await fetchStats();
    message.success(t('refresh') + '成功');
    
    // Ensure URL is clean (remove _rsc if present)
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('_rsc')) {
        url.searchParams.delete('_rsc');
        window.history.replaceState(null, '', url.pathname + url.search);
      }
    }
  };

  return (
    <PageContainer title={t('dashboardTitle')} extra={<Button icon={<ReloadOutlined />} onClick={handleRefresh}>{t('refresh')}</Button>}>
       {/* Content Stats Cards */}
       <ProCard gutter={16} ghost style={{ marginBottom: 16 }}>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('totalProducts')} value={stats.productCount} valueStyle={{ textAlign: 'center' }} />
          </ProCard>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('totalNews')} value={stats.newsCount} valueStyle={{ textAlign: 'center' }} />
          </ProCard>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('unreadInquiries')} value={stats.inquiryCount} valueStyle={{ color: '#cf1322', textAlign: 'center' }} />
          </ProCard>
       </ProCard>

       {/* Traffic Stats Cards */}
       <ProCard gutter={16} ghost>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('onlineUsers')} value={stats.onlineUsers} valueStyle={{ color: '#3f8600', textAlign: 'center' }} />
          </ProCard>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('todayViews')} value={stats.todayViews} valueStyle={{ textAlign: 'center' }} />
          </ProCard>
          <ProCard colSpan={8} layout="center" bordered loading={loading}>
            <Statistic title={t('totalViews')} value={stats.totalViews} valueStyle={{ textAlign: 'center' }} />
          </ProCard>
       </ProCard>
       
       {/* Recent Inquiries */}
       <ProCard title="最新询盘消息" headerBordered bordered style={{ marginTop: 16 }} loading={loading}>
          <List
            itemLayout="horizontal"
            dataSource={stats.recentInquiries}
            renderItem={(item: any) => (
              <List.Item
                actions={[<Button key="view" type="link" href="/manager/inquiries">查看详情</Button>]}
              >
                <List.Item.Meta
                  avatar={<MailOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                  title={<div className="font-bold">{item.name} <span className="text-gray-400 text-xs font-normal ml-2">{new Date(item.createdAt).toLocaleString()}</span></div>}
                  description={
                    <div className="flex flex-col gap-1">
                      <div>
                        {item.company && <Tag color="blue">{item.company}</Tag>}
                        {item.email && <Tag color="cyan">{item.email}</Tag>}
                        {item.wechat && <Tag color="green">微信: {item.wechat}</Tag>}
                      </div>
                      <div className="text-gray-600 line-clamp-2">{item.message}</div>
                    </div>
                  }
                />
              </List.Item>
            )}
          />
       </ProCard>

       {/* SEO Push Section */}
       <ProCard title={t('seoPush')} headerBordered bordered style={{ marginTop: 16 }}>
          <Form form={form} onFinish={handlePush} layout="vertical">
             <Form.Item label={t('baiduToken')} name="baiduToken" tooltip={t('baiduTokenTip')}>
               <Input placeholder="Baidu Token" />
             </Form.Item>
             <Form.Item label={t('urlsToPush')} name="urls" tooltip={t('oneUrlPerLine')}>
               <Input.TextArea rows={4} placeholder="https://example.com/..." />
             </Form.Item>
             <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={pushLoading}>
               {t('pushToSearchEngines')}
             </Button>
          </Form>
       </ProCard>
    </PageContainer>
  );
}
