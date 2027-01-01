'use client'
import { Button, Result } from 'antd'

export default function ManagerError({ reset }: { reset: () => void }) {
  return <Result status="error" title="页面加载失败" extra={<Button onClick={reset}>重新加载</Button>} />
}
