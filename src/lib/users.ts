import { z } from 'zod'
import { requireValid } from './api'
import bcrypt from 'bcryptjs'

export const userFields = { id: true, username: true, role: true, createdAt: true, updatedAt: true } as const
export const userData = z.object({
  username: z.string().trim().min(2).max(64).regex(/^[\p{L}\p{N}_.@-]+$/u),
  role: z.enum(['ADMIN', 'EDITOR']), password: z.string().max(64).optional(),
})

export function hashPassword(password?: string) {
  requireValid(password && password.length >= 12 && Buffer.byteLength(password) <= 72 &&
    /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password),
    '密码需为 12 至 64 位，包含大小写字母、数字和特殊字符，总长度不超过 72 字节')
  return bcrypt.hash(password, 12)
}
