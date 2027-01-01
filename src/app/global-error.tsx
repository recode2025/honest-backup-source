'use client'

import { Button, Result } from 'antd'
import Link from 'next/link'

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="zh-CN"><body>
    <main style={{ display: 'grid', minHeight: '90vh', placeItems: 'center' }}>
      <Result status="error" title="页面暂时无法加载" subTitle="请刷新后重试。" extra={[
        <Button key="retry" type="primary" onClick={reset}>重新加载</Button>, <Link key="home" href="/zh">返回首页</Link>,
      ]} />
    </main>
  </body></html>
}
