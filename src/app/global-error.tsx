'use client'

import { Button, Result } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Result
            status="error"
            title="应用程序出现错误"
            subTitle={
              <div className="space-y-2">
                <p>抱歉，应用程序遇到了意外错误。请尝试重新加载页面。</p>
                {process.env.NODE_ENV === 'development' && error.message && (
                  <details className="mt-4 p-4 bg-red-50 border border-red-200 rounded">
                    <summary className="cursor-pointer text-red-600 font-medium">
                      错误详情 (开发模式)
                    </summary>
                    <pre className="mt-2 text-sm text-red-700 whitespace-pre-wrap">
                      {error.message}
                      {error.stack && (
                        <>
                          {'\n\nStack trace:'}
                          {'\n'}{error.stack}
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
                onClick={() => reset()}
              >
                重新加载
              </Button>,
              <Button
                key="home"
                onClick={() => window.location.href = '/'}
              >
                返回首页
              </Button>
            ]}
          />
        </div>
      </body>
    </html>
  );
}