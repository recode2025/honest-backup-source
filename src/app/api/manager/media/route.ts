import { manage } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { savePhoto } from '@/lib/media'

export function GET(request: Request) {
  return manage(request, '', () => prisma.mediaAsset.findMany({
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: { id: true, url: true, name: true, folder: true, width: true, height: true, size: true },
  }), true)
}

export function POST(request: Request) {
  return manage(request, '上传图片', () => savePhoto(request), true)
}
