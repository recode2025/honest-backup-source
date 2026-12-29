'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, CheckCircle2, CloudUpload, LoaderCircle, Settings2 } from 'lucide-react';
import { ManagerPage, Panel } from '@/components/admin/ManagerUI';
import { Button } from '@/components/ui/button';
import OssUpload from '@/components/OssUpload';

type Props = { checkStorage: () => Promise<Record<string, string>> };
type Result = { status: number; ok: boolean; details: string };

export default function UploadDebugPage({ checkStorage }: Props) {
  const [config, setConfig] = useState<Record<string, string>>();
  const [pending, setPending] = useState<'config' | 'upload'>();
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result>();
  const [imageUrl, setImageUrl] = useState('');
  const [loaded, setLoaded] = useState<boolean>();

  async function inspect() {
    setPending('config');
    setError('');
    setConfig(undefined);
    try {
      setConfig(await checkStorage());
    } catch {
      setError('无法读取配置。请检查登录状态和数据库连接。');
    } finally {
      setPending(undefined);
    }
  }

  async function upload() {
    setPending('upload');
    setResult(undefined);
    try {
      const body = new FormData();
      const png = await new Promise<Blob>((resolve, reject) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG')), 'image/png');
      });
      body.append('file', png, 'test.png');
      body.append('scope', 'private');
      const response = await fetch('/api/oss/upload', { method: 'POST', body });
      const data = await response.json();
      setResult({ status: response.status, ok: response.ok && !!data.url, details: JSON.stringify(data, null, 2) });
    } catch {
      setResult({ status: 0, ok: false, details: '未收到有效响应。请检查网络连接及上传服务。' });
    } finally {
      setPending(undefined);
    }
  }

  return (
    <ManagerPage title="上传诊断" className="max-w-4xl"
      actions={<Button asChild variant="outline"><Link href="/manager/settings"><ArrowLeft aria-hidden />返回设置</Link></Button>}>
      <Panel title="存储配置" description="检查已保存的存储方式和服务器实际使用的配置。">
        <Button onClick={inspect} disabled={!!pending}>
          {pending === 'config' ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden /> : <Settings2 aria-hidden />}
          检查配置
        </Button>
        {error && <p className="mt-4 text-sm text-destructive" role="alert">{error}</p>}
        {config && (
          <dl className="mt-5 divide-y text-sm" aria-live="polite">
            {Object.entries(config).map(([name, value]) => (
              <div key={name} className="grid grid-cols-[auto_1fr] items-center gap-5 py-3">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="text-right font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>

      <Panel title="上传接口" description="测试会在当前存储位置写入一张 1 × 1 像素的 PNG 图片。">
        <Button variant="outline" onClick={upload} disabled={!!pending}>
          {pending === 'upload' ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden /> : <CloudUpload aria-hidden />}
          上传测试文件
        </Button>
        {result && (
          <div role="status" className="mt-4 space-y-2">
            <p className={result.ok ? 'font-medium' : 'text-destructive'}>
              {result.ok ? '上传成功' : '上传失败'} {result.status > 0 && '· HTTP ' + result.status}
            </p>
            <pre className="overflow-x-auto rounded-xl bg-muted p-4 text-sm">{result.details}</pre>
          </div>
        )}
      </Panel>

      <Panel title="图片显示" description="上传一张图片，检查返回的地址能否正常打开。移除预览后，文件仍会保存在服务器。">
        <OssUpload value={imageUrl} listType="text" onChange={value => {
          setLoaded(undefined);
          setImageUrl(Array.isArray(value) ? value[0] || '' : value);
        }} />
        {imageUrl && (
          <div className="mt-4 space-y-4 text-sm" role="status">
            <code className="block rounded-xl bg-muted p-4 wrap-anywhere">{imageUrl}</code>
            <Image src={imageUrl} width={260} height={180} alt="已上传的测试图片" unoptimized
              className="h-44 max-w-full rounded-xl object-contain" onLoad={() => setLoaded(true)} onError={() => setLoaded(false)} />
            {loaded === true && <p className="flex items-center gap-2"><CheckCircle2 className="size-4 text-primary" aria-hidden />图片加载成功</p>}
            {loaded === false && <p className="text-destructive">图片加载失败。请核对图片路径、访问权限和反向代理设置。</p>}
          </div>
        )}
      </Panel>
    </ManagerPage>
  );
}
