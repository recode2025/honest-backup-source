import { manage } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export { POST } from '../contact/route'

export function GET(request: Request) {
  return manage(request, '', () => prisma.inquiry.findMany({
    orderBy: { createdAt: 'desc' },
    include: { product: { select: { id: true, name: true } }, attachments: { select: { id: true, filename: true, size: true } } },
  }))
}
