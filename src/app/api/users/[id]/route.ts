import { manage, input, requireValid, idOf, type ById } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { hashPassword, userData, userFields } from '@/lib/users'

export function PUT(request: Request, context: ById) {
  return manage(request, '更新后台账号', async user => {
    const id = await idOf(context)
    const { username, role, password } = await input(request, userData)
    requireValid(id !== user.id || role === 'ADMIN', '不能更改自己的管理员权限')
    return prisma.user.update({ where: { id }, data: { username, role, password: password ? await hashPassword(password) : undefined }, select: userFields })
  })
}

export function DELETE(request: Request, context: ById) {
  return manage(request, '删除后台账号', async user => {
    const id = await idOf(context)
    requireValid(id !== user.id, '不能删除自己的账号')
    await prisma.user.delete({ where: { id } })
    return { success: true }
  })
}
