import { cookies } from 'next/headers'
import { prisma } from './prisma'
import { readSession, type Session } from './session'

export async function verifyToken(token: string): Promise<Session | null> {
  const session = await readSession(token)
  if (!session) return null
  const row = await prisma.user.findUnique({ where: { id: session.id }, select: { updatedAt: true, role: true, username: true } })
  if (!row || row.updatedAt.getTime() !== session.version || row.role.toLowerCase() !== session.role || row.username !== session.username) return null
  return { id: session.id, username: row.username, role: session.role }
}

export async function currentUser() {
  const token = (await cookies()).get('admin_token')?.value
  return token ? verifyToken(token) : null
}
