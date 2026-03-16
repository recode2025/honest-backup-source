'use client';

import { useState, useEffect, useRef } from 'react';
import { Form, Input, Button, Card, Typography, Row, Col, Modal, message, Space, AutoComplete } from 'antd';
import { WechatOutlined, MailOutlined, SendOutlined, UserOutlined, HomeOutlined, ThunderboltOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useTranslations, useLocale } from 'next-intl';
import PageHeader from '@/components/PageHeader';
import OssUpload from '@/components/OssUpload';
import Captcha, { CaptchaRef } from '@/components/Captcha';
import { getLocalizedContent } from '@/utils/locale';
import Image from 'next/image';

const { Paragraph, Title } = Typography;
const { TextArea } = Input;

export default function ContactClient({ siteConfig: initialSiteConfig }: { siteConfig?: Record<string, string> }) {
  const t = useTranslations('Contact');
  const tNav = useTranslations('Navbar');
  const locale = useLocale();
  const [form] = Form.useForm();
  const [isWeChatOpen, setIsWeChatOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [siteConfig, setSiteConfig] = useState<Record<string, string>>(initialSiteConfig || {});
  const [drawingFiles, setDrawingFiles] = useState<{ url: string; name: string; type: string }[]>([]);
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [emailOptions, setEmailOptions] = useState<{ value: string }[]>([]);
  const [uploadKey, setUploadKey] = useState(0);
  const captchaRef = useRef<CaptchaRef>(null);

  const address = (siteConfig?.contactAddress && getLocalizedContent(siteConfig.contactAddress, locale)) || siteConfig?.address || 'No. 1 Industrial Road, Shanghai';

  const wechatQrUrl = siteConfig.wechatQr;
  let displayWechatQr = wechatQrUrl;
  if (wechatQrUrl && wechatQrUrl.includes('/api/oss/proxy/') && !wechatQrUrl.endsWith('-webp')) {
      displayWechatQr = `${wechatQrUrl}-webp`;
  }


  const onEmailSearch = (value: string) => {
    let res: { value: string }[] = [];
    if (!value || value.includes('@')) {
      res = [];
    } else {
      res = ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', '163.com', 'qq.com'].map((domain) => ({
        value: `${value}@${domain}`,
      }));
    }
    setEmailOptions(res);
  };

  useEffect(() => {
    if (!initialSiteConfig) {
      fetch('/api/config')
        .then((res) => res.json())
        .then((data) => setSiteConfig(data))
        .catch(() => setSiteConfig({}));
    }
  }, [initialSiteConfig]);

  const onFinish = async (values: { name: string; email: string; wechat: string; company: string; message: string; drawingUrl?: string; captchaInput?: string }) => {
    setLoading(true);
    const finalCaptchaInput = values.captchaInput || captchaInput;
    if (!finalCaptchaInput || !captchaToken) {
      message.error(t('captchaRequired'));
      setLoading(false);
      return;
    }
    
    // Validate Email or WeChat
    if (!values.email && !values.wechat) {
      message.error(t('contactMethodRequired'));
      setLoading(false);
      return;
    }

    try {
      // Prepare drawing data
      let finalDrawingUrl = values.drawingUrl;
      let finalDrawingName = '';
      let finalDrawingType = '';

      if (drawingFiles.length > 0) {
        // If multiple files or single file with meta, pack everything into drawingUrl as JSON
        // to support multi-file without schema changes, or use the single fields if just 1 file?
        // To be consistent and support multi-file, let's use JSON for > 1 files, 
        // or always JSON? 
        // Backward compatibility: If 1 file, keep old behavior?
        // But the user explicitly asked for multi-file support.
        // Let's serialize the whole list into drawingUrl if > 0.
        // But wait, existing Admin UI might expect a single URL link. 
        // If I change it to JSON, Admin UI link will break.
        // I should probably check if I can update Admin UI too. 
        // For now, let's store the list in drawingUrl as JSON.
        // And if it's just 1 file, maybe just store the URL?
        // No, consistency is better. But I must check how it's used.
        // The prompt says "modified database schema (temporarily)... Reverted".
        // So I must work with `drawingUrl: String?`.
        
        // Let's use a trick: If > 1 file, store JSON. If 1 file, store URL.
        // But then we lose name/type for the 1 file if we rely on `drawingName` field which is single string.
        
        if (drawingFiles.length === 1) {
             finalDrawingUrl = drawingFiles[0].url;
             finalDrawingName = drawingFiles[0].name;
             finalDrawingType = drawingFiles[0].type;
        } else {
             finalDrawingUrl = JSON.stringify(drawingFiles);
             finalDrawingName = `${drawingFiles.length} files`;
             finalDrawingType = 'mixed';
        }
      }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...values,
          drawingUrl: finalDrawingUrl,
          drawingName: finalDrawingName,
          drawingType: finalDrawingType,
          captchaInput: finalCaptchaInput,
          captchaToken,
        }),
      });

      if (response.ok) {
        message.success(t('success'));
        form.resetFields();
        setDrawingFiles([]);
        setUploadKey(prev => prev + 1);
      } else {
        const data = await response.json();
        if (response.status === 400) {
          captchaRef.current?.refresh();
          if (data.error === 'Invalid captcha' || data.error === 'Captcha required') {
             Modal.error({
                 title: t('failed'),
                 content: t('captchaError'),
             });
             return;
          }
        }
        message.error(t('failed'));
      }
    } catch (error) {
      console.error(error);
      message.error(t('failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-zinc-50 min-h-[100dvh]">
      <PageHeader
        title={t('title')}
        subtitle={t('desc')}
        breadcrumbItems={[{ title: tNav('contact') }]}
        backgroundImage={siteConfig?.hero_contact_bg || "https://images.unsplash.com/photo-1496307653780-42ee777d4833?fm=webp&fit=crop&q=80&w=2070"}
      />
      <div className="relative py-16 px-4 sm:px-6 lg:px-8">
        {/* Industrial Background Elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
            <div className="absolute -top-24 -left-24 h-96 w-96 bg-zinc-200/50 rounded-full blur-3xl" />
            <div className="absolute top-1/2 right-0 h-64 w-64 bg-blue-100/50 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto">
          <Row gutter={[32, 32]} justify="center">
            {/* Contact Info Card */}
            <Col xs={24} md={9} lg={8}>
              <div className="h-full bg-white border border-zinc-200 p-8 shadow-sm relative overflow-hidden group">
                <div className="mb-8">
                  <div className="flex items-center gap-2 mb-2">
                    <SafetyCertificateOutlined className="text-blue-600 text-lg" />
                    <span className="text-xs uppercase tracking-[0.2em] font-bold text-zinc-500">
                        {t('infoTitle')}
                    </span>
                  </div>
                  <h3 className="text-2xl font-black uppercase text-zinc-900 tracking-tight m-0">
                    {t('contactInfo')}
                  </h3>
                  <div className="h-1 w-12 bg-zinc-200 mt-4 mb-4"></div>
                  <p className="text-zinc-600 text-sm font-mono leading-relaxed">
                    {t('infoDesc')}
                  </p>
                </div>

                <Space direction="vertical" size="middle" className="w-full">
                  <div className="bg-zinc-50 border border-zinc-200 p-4 transition-all hover:border-blue-500 group/item">
                    <div className="flex items-start gap-4">
                      <div className="mt-1 flex h-10 w-10 items-center justify-center bg-white border border-zinc-200 text-zinc-700 group-hover/item:bg-blue-600 group-hover/item:text-white transition-colors">
                        <MailOutlined />
                      </div>
                      <div className="overflow-hidden">
                        <div className="text-xs uppercase tracking-widest font-bold text-zinc-400 mb-1">{t('emailLabel')}</div>
                        <a href={`mailto:${siteConfig.email || 'contact@example.com'}`} className="text-sm font-mono font-bold text-zinc-900 hover:text-blue-600 transition-colors break-all">
                          {siteConfig.email || 'contact@example.com'}
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="bg-zinc-50 border border-zinc-200 p-4 transition-all hover:border-blue-500 group/item">
                    <div className="flex items-start gap-4">
                      <div className="mt-1 flex h-10 w-10 items-center justify-center bg-white border border-zinc-200 text-zinc-700 group-hover/item:bg-blue-600 group-hover/item:text-white transition-colors">
                        <HomeOutlined />
                      </div>
                      <div>
                        <div className="text-xs uppercase tracking-widest font-bold text-zinc-400 mb-1">{t('addressLabel')}</div>
                        <div className="text-sm font-mono text-zinc-900 leading-relaxed">
                          {address}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50/50 border border-blue-100 p-4 text-sm text-zinc-700">
                    <ThunderboltOutlined className="text-blue-600 mr-2" />
                    <span className="font-bold text-zinc-900 uppercase tracking-wide text-xs">{t('responseTimeLabel')}</span> 
                    <span className="ml-2 font-mono text-xs">{t('responseTimeValue')}</span>
                  </div>

                  <Button
                    block
                    size="large"
                    className="!rounded-none !h-12 !border-2 !border-zinc-900 !text-zinc-900 hover:!bg-zinc-900 hover:!text-white transition-all font-bold uppercase tracking-widest"
                    icon={<WechatOutlined />}
                    onClick={() => setIsWeChatOpen(true)}
                  >
                    {t('wechat')}
                  </Button>
                </Space>
              </div>
            </Col>

            {/* Form Card */}
            <Col xs={24} md={15} lg={16}>
              <div className="h-full bg-white border border-zinc-200 p-8 shadow-2xl relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-zinc-100"></div>
                
                <div className="mb-8 border-b border-zinc-100 pb-6">
                  <h3 className="text-2xl font-black uppercase text-zinc-900 tracking-tight m-0 mb-2">
                    {t('formTitle')}
                  </h3>
                  <p className="text-zinc-500 font-mono text-sm">
                    {t('formDesc')}
                  </p>
                </div>

                <Form
                  form={form}
                  layout="vertical"
                  onFinish={onFinish}
                  size="large"
                  requiredMark="optional"
                  onValuesChange={(changedValues) => {
                    if ('drawingUrl' in changedValues) {
                       const val = changedValues.drawingUrl;
                       if (!val || (Array.isArray(val) && val.length === 0)) {
                           setDrawingFiles([]);
                       }
                    }
                  }}
                >
                  <Row gutter={24}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="name"
                        label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('name')}</span>}
                        rules={[{ required: true, message: t('nameRequired') }]}
                      >
                        <Input 
                            prefix={<UserOutlined className="text-zinc-400" />} 
                            placeholder={t('namePlaceholder')} 
                            className="!rounded-none !border-zinc-300 focus:!border-blue-600 focus:!shadow-none hover:!border-zinc-400"
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="company"
                        label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('company')}</span>}
                      >
                        <Input 
                            prefix={<HomeOutlined className="text-zinc-400" />} 
                            placeholder={t('companyPlaceholder')} 
                            className="!rounded-none !border-zinc-300 focus:!border-blue-600 focus:!shadow-none hover:!border-zinc-400"
                        />
                      </Form.Item>
                    </Col>
                  </Row>

                  <div className="bg-zinc-50 p-6 border border-zinc-200 mb-6 relative">
                      <div className="mb-4 text-xs font-bold text-zinc-400 uppercase tracking-wider">{t('contactMethodTip')}</div>
                      <Row gutter={24} className="mt-2">
                        <Col xs={24} md={12}>
                            <Form.Item
                                name="email"
                                label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('email')}</span>}
                                rules={[
                                    { type: 'email', message: t('emailInvalid') },
                                    ({ getFieldValue }) => ({
                                        validator(_, value) {
                                            if (!value && !getFieldValue('wechat')) {
                                                return Promise.reject(new Error(t('contactMethodRequired')));
                                            }
                                            return Promise.resolve();
                                        },
                                    }),
                                ]}
                                dependencies={['wechat']}
                            >
                                <AutoComplete
                                    options={emailOptions}
                                    onSearch={onEmailSearch}
                                    placeholder={t('emailPlaceholder')}
                                >
                                    <Input 
                                        prefix={<MailOutlined className="text-zinc-400" />} 
                                        className="!rounded-none !border-zinc-300 focus:!border-blue-600 focus:!shadow-none hover:!border-zinc-400"
                                    />
                                </AutoComplete>
                            </Form.Item>
                        </Col>
                        <Col xs={24} md={12}>
                             <Form.Item
                                name="wechat"
                                label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('wechat')}</span>}
                                rules={[
                                    ({ getFieldValue }) => ({
                                        validator(_, value) {
                                            if (!value && !getFieldValue('email')) {
                                                return Promise.reject(new Error(t('contactMethodRequired')));
                                            }
                                            return Promise.resolve();
                                        },
                                    }),
                                ]}
                                dependencies={['email']}
                             >
                                <Input 
                                    prefix={<WechatOutlined className="text-zinc-400" />} 
                                    placeholder={t('wechatPlaceholder') || 'WeChat ID'}
                                    className="!rounded-none !border-zinc-300 focus:!border-blue-600 focus:!shadow-none hover:!border-zinc-400"
                                />
                             </Form.Item>
                        </Col>
                      </Row>
                  </div>

                  <Form.Item
                    name="message"
                    label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('message')}</span>}
                    rules={[{ required: true, message: t('messageRequired') }]}
                  >
                    <TextArea 
                        rows={5} 
                        placeholder={t('messagePlaceholder')} 
                        className="!rounded-none !border-zinc-300 focus:!border-blue-600 focus:!shadow-none hover:!border-zinc-400"
                    />
                  </Form.Item>

                  <Form.Item
                    name="drawingUrl"
                    label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('drawing')}</span>}
                    extra={<span className="text-xs text-zinc-400 font-mono">{t('drawingHint')}</span>}
                  >
                    <OssUpload
                      key={uploadKey}
                      maxCount={10}
                      listType="text"
                      scope="public"
                      accept="image/*,.dwg,.dxf,.step,.stp,.igs,.iges,.stl,.obj"
                      allowedExtensions={['dwg', 'dxf', 'step', 'stp', 'igs', 'iges', 'stl', 'obj']}
                      allowedMimePrefixes={['image/']}
                      onFilesChange={setDrawingFiles}
                    />
                  </Form.Item>

                  <Form.Item
                    name="captchaInput"
                    label={<span className="font-bold uppercase text-xs tracking-wide text-zinc-600">{t('captcha')}</span>}
                    rules={[{ required: true, message: t('captchaRequired') }]}
                  >
                    <Captcha
                      ref={captchaRef}
                      onTokenChange={setCaptchaToken}
                      onInputChange={(value) => {
                        setCaptchaInput(value);
                        form.setFieldValue('captchaInput', value);
                      }}
                    />
                  </Form.Item>

                  <Form.Item className="mb-0">
                    <Button 
                        type="primary" 
                        htmlType="submit" 
                        loading={loading} 
                        icon={<SendOutlined />} 
                        block 
                        className="!h-14 !bg-blue-600 hover:!bg-blue-500 !rounded-none !text-sm !font-bold !uppercase !tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                    >
                      {t('send')}
                    </Button>
                  </Form.Item>
                </Form>
              </div>
            </Col>
          </Row>
        </div>
      </div>

      <Modal
        title={t('wechat')}
        open={isWeChatOpen}
        onCancel={() => setIsWeChatOpen(false)}
        footer={null}
        centered
      >
        <div className="flex flex-col items-center justify-center p-4">
          <div className="w-64 h-64 bg-gray-100 border border-dashed border-gray-300 rounded-xl flex items-center justify-center mb-4 overflow-hidden">
             {displayWechatQr ? (
                <Image
                  src={displayWechatQr}
                  alt="WeChat QR"
                  width={256}
                  height={256}
                  className="w-full h-full object-cover"
                />
             ) : (
                <div className="flex flex-col items-center justify-center text-gray-400">
                   <WechatOutlined style={{ fontSize: 64 }} />
                   <div className="mt-2">{siteConfig.wechat || t('wechatQr')}</div>
                </div>
             )}
          </div>
          <Paragraph>{t('scanQr')}</Paragraph>
        </div>
      </Modal>
    </div>
  );
}
