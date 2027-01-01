import { run } from '@/lib/api'
import { readOssPhoto } from '@/lib/media'

export function GET(request: Request) {
  return run(() => readOssPhoto(new URL(request.url).searchParams.get('key') || ''))
}
