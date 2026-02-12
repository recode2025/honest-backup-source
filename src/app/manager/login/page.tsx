'use client';

import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { LoginForm, ProFormText, ProFormCheckbox } from '@ant-design/pro-components';
import { App, Tabs, Form } from 'antd';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Captcha, { CaptchaRef } from '@/components/Captcha';

export default function AdminLogin() {
  const { message } = App.useApp();
  const [loginType, setLoginType] = useState<string>('account');
  const [captchaToken, setCaptchaToken] = useState<string>('');
  const [captchaInput, setCaptchaInput] = useState<string>('');
  const router = useRouter();
  const captchaRef = useRef<CaptchaRef>(null);

  const handleFinish = async (values: { username: string; password: string; autoLogin?: boolean }) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: values.username,
          password: values.password,
          captchaToken,
          captchaInput,
          rememberMe: values.autoLogin
        }),
      });

      const data = await res.json();

      if (data.success) {
        message.success('登录成功');
        // Force full page reload to ensure cookies are cleared and middleware runs correctly
        window.location.href = '/manager/dashboard';
      } else {
        message.error(data.message || '登录失败');
        // Refresh captcha on failure
        captchaRef.current?.refresh();
      }
    } catch (error) {
      console.error(error);
      message.error('登录过程中发生错误');
      captchaRef.current?.refresh();
    }
  };

  return (
    <div style={{ backgroundColor: 'white', height: '100vh' }}>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          overflow: 'auto',
          backgroundImage:
            "url('https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/V-_oS6r-i7wAAAAAAAAAAAAAFl94AQBr')",
          backgroundSize: '100% 100%',
        }}
      >
        <div
            style={{
                flex: 1,
                padding: '32px 0',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
            }}
        >
            <LoginForm
              logo={null}
              title={<span style={{ color: '#000000', fontWeight: 'bold' }}>Honest 后台管理系统</span>}
              subTitle="精密制造管理门户"
              onFinish={handleFinish}
            >
              <Tabs
                activeKey={loginType}
                onChange={(activeKey) => setLoginType(activeKey)}
                centered
                items={[
                  {
                    key: 'account',
                    label: '账号登录',
                  },
                ]}
              />
              {loginType === 'account' && (
                <>
                  <ProFormText
                    name="username"
                    fieldProps={{
                      size: 'large',
                      prefix: <UserOutlined className={'prefixIcon'} />,
                    }}
                    placeholder={'请输入用户名'}
                    rules={[
                      {
                        required: true,
                        message: '请输入用户名！',
                      },
                    ]}
                  />
                  <ProFormText.Password
                    name="password"
                    fieldProps={{
                      size: 'large',
                      prefix: <LockOutlined className={'prefixIcon'} />,
                    }}
                    placeholder={'请输入密码'}
                    rules={[
                      {
                        required: true,
                        message: '请输入密码！',
                      },
                    ]}
                  />
                  <Form.Item
                    label="验证码"
                    required
                    rules={[{ required: true, message: '请输入验证码！' }]}
                  >
                     <Captcha 
                        ref={captchaRef}
                        onTokenChange={setCaptchaToken}
                        onInputChange={setCaptchaInput}
                     />
                  </Form.Item>
                  <div style={{ marginBottom: 24 }}>
                      <ProFormCheckbox noStyle name="autoLogin">
                        自动登录（7天）
                      </ProFormCheckbox>
                  </div>
                </>
              )}
            </LoginForm>
        </div>
      </div>
    </div>
  );
}
