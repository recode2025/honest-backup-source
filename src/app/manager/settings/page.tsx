'use client';

import { PageContainer, ProForm, ProFormText, ProFormTextArea, ProFormList, ProFormGroup, ModalForm, ProFormSelect } from '@ant-design/pro-components';
import { message, Card, Tabs, Button, Alert } from 'antd';
import { useEffect, useState, useRef } from 'react';
import { DownloadOutlined, DatabaseOutlined } from '@ant-design/icons';
import OssUpload from '@/components/OssUpload';
import MultiLangInput, { MultiLangValue } from '@/components/admin/MultiLangInput';

export default function SettingsPage() {
  const [initialValues, setInitialValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [form] = ProForm.useForm();

  useEffect(() => {
    fetch('/api/config')
      .then((res) => res.json())
      .then((data) => {
        const parseMulti = (value: unknown): MultiLangValue => {
          if (typeof value === 'object' && value !== null) {
            return value as MultiLangValue;
          }
          if (typeof value === 'string') {
            try {
              const parsed = JSON.parse(value);
              if (typeof parsed === 'object' && parsed !== null) return parsed as MultiLangValue;
            } catch {}
          }
          return { zh: '', en: '', ja: '' };
        };

        const parseJson = (value: unknown, defaultVal: any[]) => {
            if (typeof value === 'string') {
                try {
                    return JSON.parse(value);
                } catch {}
            }
            if (Array.isArray(value)) return value;
            return defaultVal;
        };

        setInitialValues({
          ...data,
          title: parseMulti(data.title),
          description: parseMulti(data.description),
          copyright: parseMulti(data.copyright),
          
          // About Page
          about_page_title: parseMulti(data.about_page_title),
          about_page_subtitle: parseMulti(data.about_page_subtitle),
          about_intro_title: parseMulti(data.about_intro_title),
          about_intro_desc_1: parseMulti(data.about_intro_desc_1),
          about_intro_desc_2: parseMulti(data.about_intro_desc_2),
          about_values_title: parseMulti(data.about_values_title),
          about_milestones_title: parseMulti(data.about_milestones_title),
          about_cap_title: parseMulti(data.about_cap_title),
          about_team_title: parseMulti(data.about_team_title),
          about_team_desc_1: parseMulti(data.about_team_desc_1),
          about_team_desc_2: parseMulti(data.about_team_desc_2),
          about_global_title: parseMulti(data.about_global_title),
          about_global_desc: parseMulti(data.about_global_desc),
          about_stat_1_label: parseMulti(data.about_stat_1_label),
          about_stat_2_label: parseMulti(data.about_stat_2_label),
          about_stat_3_label: parseMulti(data.about_stat_3_label),
          about_stat_4_label: parseMulti(data.about_stat_4_label),

          // Lists
          about_milestones: parseJson(data.about_milestones, []),
          about_values: parseJson(data.about_values, []),
          about_capabilities: parseJson(data.about_capabilities, []),
          about_cap_tags: parseJson(data.about_cap_tags, []),
          
          // Contact
          contactAddress: parseMulti(data.contactAddress),

          // Home Page
          heroTitle: parseMulti(data.heroTitle),
          heroDesc: parseMulti(data.heroDesc),
          home_core_title: parseMulti(data.home_core_title),
          home_core_desc: parseMulti(data.home_core_desc),
          home_feature_1_title: parseMulti(data.home_feature_1_title),
          home_feature_1_desc: parseMulti(data.home_feature_1_desc),
          home_feature_2_title: parseMulti(data.home_feature_2_title),
          home_feature_2_desc: parseMulti(data.home_feature_2_desc),
          home_feature_3_title: parseMulti(data.home_feature_3_title),
          home_feature_3_desc: parseMulti(data.home_feature_3_desc),

          capTitle: parseMulti(data.capTitle),
          capDesc: parseMulti(data.capDesc),
          capItem1: parseMulti(data.capItem1),
          capItem2: parseMulti(data.capItem2),
          capItem3: parseMulti(data.capItem3),
          capItem4: parseMulti(data.capItem4),

          home_capability_image_1: data.home_capability_image_1 || '',
          home_capability_image_2: data.home_capability_image_2 || '',
          home_capability_image_3: data.home_capability_image_3 || '',
          home_capability_image_4: data.home_capability_image_4 || '',

          // SMTP Settings
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port || '',
          smtp_user: data.smtp_user || '',
          smtp_pass: data.smtp_pass || '',
          smtp_from: data.smtp_from || '',
          smtp_to: data.smtp_to || '',

          // OSS Settings - Default to direct access for bandwidth savings
          oss_access_mode: data.oss_access_mode || 'direct',
          oss_domain: data.oss_domain || '',
        });
        setLoading(false);
      })
      .catch(() => {
        message.error('加载设置失败');
        setLoading(false);
      });
  }, []);

  const handleFinish = async (values: Record<string, unknown>) => {
    try {
      // Serialize lists to strings
      const payload = { ...values };
      ['about_milestones', 'about_values', 'about_capabilities', 'about_cap_tags'].forEach(key => {
          if (payload[key]) {
              payload[key] = JSON.stringify(payload[key]);
          }
      });

      console.log('Saving settings with logo:', payload.logo); // Debug log

      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const updatedConfig = await res.json();
        console.log('Updated config received:', updatedConfig.logo); // Debug log

        // Update form with the latest values
        setInitialValues(prev => ({ ...prev, ...updatedConfig }));

        message.success('设置已保存，刷新页面查看更新');

        // Force a brief delay then reload to see the changes
        setTimeout(() => {
          window.location.reload();
        }, 1000);

        return true;
      } else {
        const errorData = await res.json();
        console.error('Save failed:', errorData);
        message.error(`保存设置失败: ${errorData.error || '未知错误'}`);
        return false;
      }
    } catch (error) {
      console.error('Save error:', error);
      message.error('保存设置失败');
      return false;
    }
  };

  if (loading) return <div>正在加载...</div>;

  return (
    <PageContainer title="站点设置">
      <Card>
        <ProForm
          form={form}
          initialValues={initialValues}
          onFinish={handleFinish}
          submitter={{
            searchConfig: {
              submitText: '保存设置',
            },
            resetButtonProps: {
              style: { display: 'none' },
            },
          }}
        >
          <Tabs items={[
            {
              key: 'basic',
              label: '基本设置',
              children: (
                <>
                  <Card title="网站信息" className="mb-6">
                    <ProForm.Item name="title" label="网站名称" rules={[{ required: true, message: '请输入网站名称' }]}>
                      <MultiLangInput placeholder="请输入网站名称" />
                    </ProForm.Item>
          
                    <ProForm.Item name="description" label="网站描述">
                      <MultiLangInput placeholder="请输入 SEO 描述" isTextArea />
                    </ProForm.Item>
          
                    <ProFormText
                      name="siteUrl"
                      label="站点地址 (Site URL)"
                      placeholder="例如：https://www.example.com"
                      tooltip="用于生成 Sitemap 和 SEO 相关链接"
                    />

                    <ProForm.Item name="logo" label="网站 Logo">
                      <OssUpload />
                    </ProForm.Item>

                    <ProForm.Item name="copyright" label="页脚版权">
                      <MultiLangInput placeholder="例如：2024 某某公司 保留所有权利" />
                    </ProForm.Item>
          
                    <ProFormText
                      name="icp"
                      label="ICP备案号"
                      placeholder="请输入备案号"
                    />
                  </Card>

                  <Card title="页面 Hero 图片 (Page Headers)" className="mb-6">
                    <ProFormGroup title="关于我们 (About)">
                      <ProForm.Item label="背景图片" name="hero_about_bg">
                         <OssUpload showStyleConfig />
                      </ProForm.Item>
                    </ProFormGroup>
                    <ProFormGroup title="产品中心 (Products)">
                      <ProForm.Item label="背景图片" name="hero_products_bg">
                         <OssUpload showStyleConfig />
                      </ProForm.Item>
                    </ProFormGroup>
                    <ProFormGroup title="新闻资讯 (News)">
                      <ProForm.Item label="背景图片" name="hero_news_bg">
                         <OssUpload showStyleConfig />
                      </ProForm.Item>
                    </ProFormGroup>
                    <ProFormGroup title="联系我们 (Contact)">
                      <ProForm.Item label="背景图片" name="hero_contact_bg">
                         <OssUpload showStyleConfig />
                      </ProForm.Item>
                    </ProFormGroup>
                  </Card>

                  <Card title="联系信息" className="mb-6">
                    <ProFormText
                      name="email"
                      label="联系邮箱"
                      placeholder="contact@example.com"
                    />
          
                    <ProFormGroup title="微信设置">
                      <ProFormText
                        name="wechat"
                        label="微信号"
                        placeholder="请输入微信号"
                        width="md"
                      />
                      <ProFormText
                        name="wechatQr"
                        label="微信二维码图片 URL"
                        placeholder="请输入微信二维码图片链接"
                        width="lg"
                        tooltip="填写二维码图片的 URL 地址，将在关于我们等页面展示"
                      />
                    </ProFormGroup>
          
                    <ProForm.Item name="contactAddress" label="公司地址 (多语言)">
                      <MultiLangInput placeholder="请输入公司地址" />
                    </ProForm.Item>


                  </Card>
                </>
              )
            },
            {
              key: 'home',
              label: '首页设置',
              children: (
                <>
                  <Card title="首页首屏 (Hero Section)" className="mb-6">
                    <ProFormGroup>
                      <ProForm.Item name="heroTitle" label="主标题" className="w-full">
                        <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="heroDesc" label="描述文本" className="w-full">
                        <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>
                    <ProForm.Item name="heroImage" label="背景图片">
                      <OssUpload showStyleConfig />
                    </ProForm.Item>
                  </Card>

                  <Card title="核心竞争力 (Core Competitiveness)" className="mb-6">
                    <ProFormGroup>
                      <ProForm.Item name="home_core_title" label="板块标题" className="w-full">
                        <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="home_core_desc" label="板块描述" className="w-full">
                        <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>
                    
                    <div className="font-bold text-gray-500 mb-4 mt-2">特性 1 (CNC 精密加工)</div>
                    <ProFormGroup>
                      <ProForm.Item name="home_feature_1_title" label="标题" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="home_feature_1_desc" label="描述" className="w-full">
                         <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>

                    <div className="font-bold text-gray-500 mb-4 mt-2">特性 2 (质量体系认证)</div>
                    <ProFormGroup>
                      <ProForm.Item name="home_feature_2_title" label="标题" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="home_feature_2_desc" label="描述" className="w-full">
                         <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>

                    <div className="font-bold text-gray-500 mb-4 mt-2">特性 3 (全球供应链)</div>
                    <ProFormGroup>
                      <ProForm.Item name="home_feature_3_title" label="标题" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="home_feature_3_desc" label="描述" className="w-full">
                         <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>
                  </Card>

                  <Card title="精密制造能力展示 (Manufacturing Capabilities)" className="mb-6">
                    <ProFormGroup>
                      <ProForm.Item name="capTitle" label="板块标题" className="w-full">
                        <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="capDesc" label="板块描述" className="w-full">
                        <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormGroup>

                    <div className="font-bold text-gray-500 mb-4 mt-2">能力列表 (4项)</div>
                    <ProFormGroup>
                      <ProForm.Item name="capItem1" label="能力 1" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="capItem2" label="能力 2" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="capItem3" label="能力 3" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="capItem4" label="能力 4" className="w-full">
                         <MultiLangInput />
                      </ProForm.Item>
                    </ProFormGroup>

                    <div className="mb-4 mt-6 font-bold text-gray-500">
                      展示图片 (4张)
                    </div>
                    <ProFormGroup>
                      <ProForm.Item name="home_capability_image_1" label="图片 1 (左上)" tooltip="建议尺寸: 600x600">
                        <OssUpload />
                      </ProForm.Item>
                      <ProForm.Item name="home_capability_image_2" label="图片 2 (右上)" tooltip="建议尺寸: 600x600">
                        <OssUpload />
                      </ProForm.Item>
                    </ProFormGroup>
                    <ProFormGroup>
                      <ProForm.Item name="home_capability_image_3" label="图片 3 (左下)" tooltip="建议尺寸: 600x600">
                        <OssUpload />
                      </ProForm.Item>
                      <ProForm.Item name="home_capability_image_4" label="图片 4 (右下)" tooltip="建议尺寸: 600x600">
                        <OssUpload />
                      </ProForm.Item>
                    </ProFormGroup>
                  </Card>
                </>
              )
            },
            {
              key: 'database',
              label: '数据库管理',
              children: (
                <Card title="数据库备份" extra={<DatabaseOutlined />}>
                  <Alert
                    message="安全提示"
                    description="导出数据库包含所有敏感数据，请妥善保管导出的 SQL 文件。操作需要管理员密码确认。"
                    type="warning"
                    showIcon
                    style={{ marginBottom: 24 }}
                  />
                  
                  <ModalForm
                    title="导出数据库备份"
                    trigger={
                      <Button type="primary" icon={<DownloadOutlined />}>
                        一键导出数据库
                      </Button>
                    }
                    width={400}
                    submitter={{
                      searchConfig: {
                        submitText: '确认导出',
                        resetText: '取消',
                      },
                    }}
                    onFinish={async (values) => {
                      try {
                        const hide = message.loading('正在导出数据库...', 0);
                        const response = await fetch('/api/manager/database/export', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ password: values.password }),
                        });

                        if (!response.ok) {
                          const data = await response.json();
                          hide();
                          message.error(data.error || '导出失败');
                          return false;
                        }

                        // Handle file download
                        const blob = await response.blob();
                        const url = window.URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        // Get filename from header or default
                        const contentDisposition = response.headers.get('Content-Disposition');
                        let filename = `backup_${new Date().toISOString().slice(0, 10)}.sql`;
                        if (contentDisposition) {
                          const match = contentDisposition.match(/filename="(.+)"/);
                          if (match && match[1]) filename = match[1];
                        }
                        
                        a.download = filename;
                        document.body.appendChild(a);
                        a.click();
                        window.URL.revokeObjectURL(url);
                        document.body.removeChild(a);
                        
                        hide();
                        message.success('数据库导出成功');
                        return true;
                      } catch (error) {
                        message.error('请求失败，请稍后重试');
                        return false;
                      }
                    }}
                  >
                    <ProFormText.Password
                      name="password"
                      label="管理员密码"
                      placeholder="请输入当前登录密码以确认身份"
                      rules={[{ required: true, message: '请输入密码' }]}
                    />
                  </ModalForm>
                </Card>
              )
            },
            {
              key: 'oss',
              label: '存储设置',
              children: (
                <ProForm.Group title="存储配置">
                   <ProFormSelect
                     name="storage_provider"
                     label="存储方式"
                     options={[
                       { label: '阿里云 OSS', value: 'oss' },
                       { label: '本地存储 (Local)', value: 'local' },
                     ]}
                     initialValue="oss"
                     tooltip="选择 '本地存储' 将文件保存在服务器 public/uploads 目录"
                   />

                   <ProFormSelect
                     name="oss_access_mode"
                     label="OSS访问模式"
                     options={[
                       { label: '直接访问 (公有读，节省带宽)', value: 'direct' },
                       { label: '代理访问 (通过服务器)', value: 'proxy' },
                     ]}
                     initialValue="direct"
                     tooltip="直接访问：图片直接从OSS CDN加载，节省服务器带宽；代理访问：通过服务器中转，适用于私有bucket"
                   />

                   <ProForm.Group title="阿里云 OSS 设置" tooltip="仅在存储方式为 '阿里云 OSS' 时生效">
                     <ProFormText.Password
                       name="oss_access_key_id"
                       label="Access Key ID"
                       placeholder="请输入 Access Key ID"
                     />
                     <ProFormText.Password
                       name="oss_access_key_secret"
                       label="Access Key Secret"
                       placeholder="请输入 Access Key Secret"
                     />
                     <ProFormText
                       name="oss_bucket"
                       label="Bucket 名称"
                       placeholder="请输入 Bucket 名称"
                     />
                     <ProFormText
                       name="oss_region"
                       label="Region (区域)"
                       placeholder="例如：oss-cn-shanghai"
                     />
                     <ProFormText
                       name="oss_domain"
                       label="OSS 自定义域名"
                       placeholder="例如：https://cdn.yoursite.com 或留空使用默认域名"
                       tooltip="如果配置了CDN/DCDN自定义域名，填写此处以获得更好的访问速度"
                     />
                   </ProForm.Group>

                   <div className="mt-6">
                     <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 w-full">
                       <div className="mb-3">
                         <h4 className="text-sm font-bold text-blue-800 mb-2">🔧 URL转换工具</h4>
                         <p className="text-xs text-blue-600">
                           如果您刚设置了"直接访问"模式，可以使用此工具将数据库中现有的代理URL批量转换为直接OSS URL，立即节省服务器带宽。
                         </p>
                       </div>
                       <div className="flex gap-2">
                         <Button
                           type="default"
                           size="small"
                           onClick={async () => {
                             try {
                               const response = await fetch('/api/manager/convert-urls', {
                                 method: 'POST',
                                 headers: { 'Content-Type': 'application/json' },
                                 body: JSON.stringify({ dryRun: true })
                               });
                               const result = await response.json();
                               if (response.ok) {
                                 message.info(`发现 ${result.updatesFound} 个可转换的代理URL`);
                               } else {
                                 message.error(result.error || '检查失败');
                               }
                             } catch (error) {
                               message.error('检查失败');
                             }
                           }}
                         >
                           检查可转换URL数量
                         </Button>
                         <Button
                           type="primary"
                           size="small"
                           onClick={async () => {
                             try {
                               const hide = message.loading('正在转换URL...', 0);
                               const formValues = form.getFieldsValue();
                               const customDomain = formValues.oss_domain || '';
                               const response = await fetch('/api/manager/convert-urls', {
                                 method: 'POST',
                                 headers: { 'Content-Type': 'application/json' },
                                 body: JSON.stringify({ dryRun: false, customDomain })
                               });
                               const result = await response.json();
                               hide();
                               if (response.ok) {
                                 message.success(`成功转换 ${result.updatesFound} 个URL，正在刷新页面...`);
                                 setTimeout(() => window.location.reload(), 1500);
                               } else {
                                 message.error(result.error || '转换失败');
                               }
                             } catch (error) {
                               message.error('转换失败');
                             }
                           }}
                         >
                           立即转换为直接URL
                         </Button>
                       </div>
                     </div>
                   </div>
                </ProForm.Group>
              )
            },
            {
              key: 'email',
              label: '邮件通知',
              children: (
                <Card title="SMTP 配置" className="mb-6">
                  <ProFormGroup>
                    <ProFormText name="smtp_host" label="SMTP 服务器" placeholder="例如: smtp.gmail.com" width="md" />
                    <ProFormText name="smtp_port" label="SMTP 端口" placeholder="例如: 465 或 587" width="sm" />
                  </ProFormGroup>
                  <ProFormGroup>
                    <ProFormText name="smtp_user" label="SMTP 用户名" placeholder="例如: user@example.com" width="md" />
                    <ProFormText.Password name="smtp_pass" label="SMTP 密码" placeholder="应用专用密码" width="md" />
                  </ProFormGroup>
                  <ProFormGroup>
                    <ProFormText name="smtp_from" label="发件人邮箱" placeholder="例如: no-reply@example.com" width="md" />
                    <ProFormText name="smtp_to" label="接收通知邮箱" placeholder="例如: admin@example.com" width="md" tooltip="新询盘通知将发送到此邮箱" />
                  </ProFormGroup>
                </Card>
              )
            },
            {
              key: 'about',
              label: '关于我们',
              children: (
                <>
                  <ProForm.Group title="头部信息">
                    <ProForm.Item name="about_page_title" label="页面标题" className="w-full">
                      <MultiLangInput />
                    </ProForm.Item>
                    <ProForm.Item name="about_page_subtitle" label="页面副标题" className="w-full">
                      <MultiLangInput />
                    </ProForm.Item>
                  </ProForm.Group>

                  <ProForm.Group title="公司简介">
                    <ProForm.Item name="about_intro_title" label="简介标题" className="w-full">
                      <MultiLangInput />
                    </ProForm.Item>
                    <ProForm.Item name="about_intro_desc_1" label="简介段落1" className="w-full">
                      <MultiLangInput isTextArea />
                    </ProForm.Item>
                    <ProForm.Item name="about_intro_desc_2" label="简介段落2" className="w-full">
                      <MultiLangInput isTextArea />
                    </ProForm.Item>
                  </ProForm.Group>

                  <ProForm.Group title="关键数据">
                    <ProForm.Item name="about_stat_1_label" label="数据1标签">
                        <MultiLangInput />
                    </ProForm.Item>
                    <ProForm.Item name="about_stat_2_label" label="数据2标签">
                        <MultiLangInput />
                    </ProForm.Item>
                    <ProForm.Item name="about_stat_3_label" label="数据3标签">
                        <MultiLangInput />
                    </ProForm.Item>
                    <ProForm.Item name="about_stat_4_label" label="数据4标签">
                        <MultiLangInput />
                    </ProForm.Item>
                  </ProForm.Group>

                  <ProForm.Group title="核心价值 (List)" className="w-full">
                    <ProForm.Item name="about_values_title" label="板块标题" className="w-full">
                        <MultiLangInput />
                    </ProForm.Item>
                    <ProFormList
                      name="about_values"
                      creatorButtonProps={{ position: 'bottom', creatorButtonText: '添加核心价值' }}
                      itemRender={({ listDom, action }) => (
                         <ProForm.Group>
                            <div className="flex-1 w-full">{listDom}</div>
                            {action}
                         </ProForm.Group>
                      )}
                    >
                      <ProForm.Item name="title" label="标题">
                        <MultiLangInput />
                      </ProForm.Item>
                      <ProForm.Item name="desc" label="描述">
                        <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormList>
                  </ProForm.Group>

                  <ProForm.Group title="发展里程碑 (Timeline)" className="w-full">
                    <ProForm.Item name="about_milestones_title" label="板块标题" className="w-full">
                        <MultiLangInput />
                    </ProForm.Item>
                    <ProFormList
                      name="about_milestones"
                      creatorButtonProps={{ position: 'bottom', creatorButtonText: '添加里程碑' }}
                      itemRender={({ listDom, action }) => (
                         <ProForm.Group>
                            <div className="flex-1 w-full">{listDom}</div>
                            {action}
                         </ProForm.Group>
                      )}
                    >
                      <ProFormText name="year" label="年份" placeholder="2025" />
                      <ProForm.Item name="content" label="内容">
                        <MultiLangInput isTextArea />
                      </ProForm.Item>
                    </ProFormList>
                  </ProForm.Group>

                  <ProForm.Group title="能力与资质" className="w-full">
                    <ProForm.Item name="about_cap_title" label="板块标题" className="w-full">
                        <MultiLangInput />
                    </ProForm.Item>
                    <div className="w-full mb-4 font-bold text-gray-500">能力列表 (List)</div>
                    <ProFormList
                      name="about_capabilities"
                      creatorButtonProps={{ position: 'bottom', creatorButtonText: '添加能力' }}
                    >
                       <ProForm.Item name="text" label="描述">
                          <MultiLangInput />
                       </ProForm.Item>
                    </ProFormList>
                    
                    <div className="w-full mt-6 mb-4 font-bold text-gray-500">标签列表 (Tags)</div>
                    <ProFormList
                      name="about_cap_tags"
                      creatorButtonProps={{ position: 'bottom', creatorButtonText: '添加标签' }}
                    >
                       <ProForm.Item name="text" label="标签文本">
                          <MultiLangInput />
                       </ProForm.Item>
                    </ProFormList>
                  </ProForm.Group>

                  <ProForm.Group title="团队与全球服务" className="w-full">
                     <ProForm.Item name="about_team_title" label="团队标题" className="w-full">
                        <MultiLangInput />
                     </ProForm.Item>
                     <ProForm.Item name="about_team_desc_1" label="团队描述1" className="w-full">
                        <MultiLangInput isTextArea />
                     </ProForm.Item>
                     <ProForm.Item name="about_team_desc_2" label="团队描述2" className="w-full">
                        <MultiLangInput isTextArea />
                     </ProForm.Item>
                     
                     <ProForm.Item name="about_global_title" label="全球服务标题" className="w-full">
                        <MultiLangInput />
                     </ProForm.Item>
                     <ProForm.Item name="about_global_desc" label="全球服务描述" className="w-full">
                        <MultiLangInput isTextArea />
                     </ProForm.Item>
                  </ProForm.Group>
                </>
              )
            }
          ]} />
        </ProForm>
      </Card>
    </PageContainer>
  );
}
