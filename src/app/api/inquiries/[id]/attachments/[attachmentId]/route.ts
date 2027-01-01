import { idOf, manage, requireValid } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export function GET(request: Request, context: { params: Promise<{ id: string; attachmentId: string }> }) {
  return manage(request, '下载询价附件', async () => {
    const { attachmentId } = await context.params
    const item = await prisma.inquiryAttachment.findUnique({ where: { id: attachmentId, inquiryId: await idOf(context) } })
    requireValid(item, '找不到附件', 404)
    return new Response(new Uint8Array(item.content), { headers: {
      'Content-Type': 'application/octet-stream', 'Content-Length': String(item.size),
      'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(item.filename).replaceAll("'", '%27'),
      'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    } })
  })
}
