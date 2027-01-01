import { manage, ApiError } from '@/lib/api'

// Uploads are validated and transcoded server-side before writing to the bucket.
export function GET(request: Request) {
  return manage(request, '', async () => { throw new ApiError('请从素材库上传图片', 410) }, true)
}
