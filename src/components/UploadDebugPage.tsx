'use client';

import { useState } from 'react';
import { Card, Button, Alert, Divider, Space, Typography } from 'antd';
import OssUpload from '@/components/OssUpload';

const { Title, Text, Paragraph } = Typography;

export default function UploadTestPage() {
  const [imageUrl, setImageUrl] = useState<string>('');
  const [debugInfo, setDebugInfo] = useState<{
    configStatus?: string;
    uploadResponse?: any;
    error?: string;
  }>({});

  // 测试配置状态
  const testConfig = async () => {
    try {
      const response = await fetch('/api/config');
      const config = await response.json();

      console.log('当前配置:', config);

      setDebugInfo(prev => ({
        ...prev,
        configStatus: JSON.stringify({
          storage_provider: config.storage_provider || 'unknown',
          oss_access_key_id: config.oss_access_key_id ? '已配置' : '未配置',
          oss_bucket: config.oss_bucket || '未配置',
          oss_region: config.oss_region || '未配置',
          oss_access_mode: config.oss_access_mode || 'unknown'
        }, null, 2)
      }));
    } catch (error) {
      setDebugInfo(prev => ({
        ...prev,
        error: `配置检查失败: ${error}`
      }));
    }
  };

  // 测试直接上传
  const testDirectUpload = async () => {
    try {
      // 创建一个测试文件
      const testFile = new File(['test'], 'test.txt', { type: 'text/plain' });
      const formData = new FormData();
      formData.append('file', testFile);
      formData.append('scope', 'private');

      const response = await fetch('/api/oss/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      setDebugInfo(prev => ({
        ...prev,
        uploadResponse: {
          status: response.status,
          data: result
        }
      }));

      if (response.ok) {
        console.log('上传成功:', result);
      } else {
        console.error('上传失败:', result);
      }
    } catch (error) {
      setDebugInfo(prev => ({
        ...prev,
        error: `直接上传测试失败: ${error}`
      }));
    }
  };

  // 处理图片URL变化的适配器函数
  const handleImageUrlChange = (url: string | string[]) => {
    if (Array.isArray(url)) {
      setImageUrl(url[0] || '');
    } else {
      setImageUrl(url || '');
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <Title level={2}>图片上传问题诊断工具</Title>

      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        {/* 配置检查 */}
        <Card title="1. 存储配置检查">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button type="primary" onClick={testConfig}>
              检查当前存储配置
            </Button>

            {debugInfo.configStatus && (
              <Alert
                message="当前配置"
                description={
                  <pre style={{ fontSize: '12px', marginTop: '8px' }}>
                    {debugInfo.configStatus}
                  </pre>
                }
                type="info"
                showIcon
              />
            )}
          </Space>
        </Card>

        {/* 直接API测试 */}
        <Card title="2. 上传API测试">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button onClick={testDirectUpload}>
              测试直接上传API (文本文件)
            </Button>

            {debugInfo.uploadResponse && (
              <Alert
                message={`上传测试结果 (状态: ${debugInfo.uploadResponse.status})`}
                description={
                  <pre style={{ fontSize: '12px', marginTop: '8px' }}>
                    {JSON.stringify(debugInfo.uploadResponse.data, null, 2)}
                  </pre>
                }
                type={debugInfo.uploadResponse.status === 200 ? "success" : "error"}
                showIcon
              />
            )}
          </Space>
        </Card>

        {/* 图片上传组件测试 */}
        <Card title="3. 图片上传组件测试">
          <Space direction="vertical" style={{ width: '100%' }}>
            <Text>当前图片URL: {imageUrl || '未选择'}</Text>

            <OssUpload
              value={imageUrl}
              onChange={handleImageUrlChange}
              accept="image/*"
              listType="picture-card"
              maxCount={1}
            />

            {imageUrl && (
              <div>
                <Paragraph>生成的URL: <code>{imageUrl}</code></Paragraph>
                <img
                  src={imageUrl}
                  alt="上传的图片"
                  style={{ maxWidth: 200, maxHeight: 200, border: '1px solid #ddd' }}
                  onLoad={() => console.log('图片加载成功')}
                  onError={(e) => console.error('图片加载失败:', e)}
                />
              </div>
            )}
          </Space>
        </Card>

        {/* 错误信息 */}
        {debugInfo.error && (
          <Alert
            message="错误信息"
            description={debugInfo.error}
            type="error"
            showIcon
            closable
          />
        )}

        <Divider />

        <Card title="诊断说明" type="inner">
          <Paragraph>
            <Text strong>问题症状：</Text> 上传显示成功，但前台和后台都不显示图片
          </Paragraph>

          <Paragraph>
            <Text strong>可能原因：</Text>
          </Paragraph>
          <ul>
            <li>OSS 配置不完整或错误</li>
            <li>存储模式配置问题 (OSS vs 本地存储)</li>
            <li>返回的 URL 路径不正确</li>
            <li>图片访问权限问题</li>
            <li>Nginx 代理配置问题</li>
          </ul>

          <Paragraph>
            请依次执行上述测试，并检查浏览器控制台的错误信息。
          </Paragraph>
        </Card>
      </Space>
    </div>
  );
}