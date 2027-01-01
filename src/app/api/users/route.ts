import { manage, input } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { hashPassword, userData, userFields } from '@/lib/users'

export function GET(request: Request) {
  return manage(request, '', async () => {
    const data = await prisma.user.findMany({ select: userFields, orderBy: { createdAt: 'asc' } })
    return { data, total: data.length, success: true }
  })
}

export function POST(request: Request) {
  return manage(request, '创建后台账号', async () => {
    const { username, role, password } = await input(request, userData)
    return prisma.user.create({ data: { username, role, password: await hashPassword(password) }, select: userFields })
  })
}
