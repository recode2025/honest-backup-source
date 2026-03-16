import UploadDebugPage from '@/components/UploadDebugPage';

// 禁用静态生成，因为这是一个调试页面
export const dynamic = 'force-dynamic';

export default function DebugUploadPage() {
  return <UploadDebugPage />;
}