'use client'

import React, { Component, ReactNode } from 'react';
import { Result, Button } from 'antd';
import { ReloadOutlined, HomeOutlined } from '@ant-design/icons';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Result
            status="error"
            title="页面加载错误"
            subTitle={
              <div className="space-y-2">
                <p>页面遇到了错误，请尝试刷新页面或返回首页。</p>
                {process.env.NODE_ENV === 'development' && this.state.error?.message && (
                  <details className="mt-4 p-4 bg-red-50 border border-red-200 rounded text-left">
                    <summary className="cursor-pointer text-red-600 font-medium">
                      错误详情 (开发模式)
                    </summary>
                    <pre className="mt-2 text-sm text-red-700 whitespace-pre-wrap">
                      {this.state.error.message}
                      {this.state.error.stack && (
                        <>
                          {'\n\nStack trace:'}
                          {'\n'}{this.state.error.stack}
                        </>
                      )}
                    </pre>
                  </details>
                )}
              </div>
            }
            extra={[
              <Button
                key="reload"
                type="primary"
                icon={<ReloadOutlined />}
                onClick={() => window.location.reload()}
              >
                刷新页面
              </Button>,
              <Button
                key="home"
                icon={<HomeOutlined />}
                onClick={() => window.location.href = '/'}
              >
                返回首页
              </Button>
            ]}
          />
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;