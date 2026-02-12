'use client';

import { useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';
import { Spin, Input, Row, Col } from 'antd';

interface CaptchaProps {
  onTokenChange: (token: string) => void;
  onInputChange: (value: string) => void;
}

export interface CaptchaRef {
  refresh: () => void;
}

const Captcha = forwardRef<CaptchaRef, CaptchaProps>(({ onTokenChange, onInputChange }, ref) => {
  const [svg, setSvg] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const fetchCaptcha = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/auth/captcha?t=${Date.now()}`);
      const data = await res.json();
      setSvg(data.svg);
      onTokenChange(data.token);
    } catch (error) {
      console.error('Failed to fetch captcha', error);
    } finally {
      setLoading(false);
    }
  }, [onTokenChange]);

  useImperativeHandle(ref, () => ({
    refresh: fetchCaptcha
  }));

  useEffect(() => {
    fetchCaptcha();
  }, [fetchCaptcha]);

  return (
    <Row gutter={8} align="middle">
      <Col span={14}>
        <Input 
          placeholder="请输入验证码" 
          onChange={(e) => onInputChange(e.target.value)}
          maxLength={4}
          size="large"
        />
      </Col>
      <Col span={10} className="flex items-center">
        <div 
          className="cursor-pointer flex items-center justify-center overflow-hidden rounded border border-gray-200 hover:border-blue-500 transition-colors"
          onClick={fetchCaptcha}
          title="点击刷新"
          style={{ height: '40px', width: '100%', position: 'relative' }}
        >
          {loading ? (
            <Spin size="small" />
          ) : (
            <div dangerouslySetInnerHTML={{ __html: svg }} style={{ display: 'flex' }} />
          )}
        </div>
      </Col>
    </Row>
  );
});

Captcha.displayName = 'Captcha';

export default Captcha;
