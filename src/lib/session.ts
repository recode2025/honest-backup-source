import { jwtVerify, SignJWT } from 'jose'
import type { User } from '@prisma/client'

export type Session = { id: number; username: string; role: 'admin' | 'editor' }
const issuer = 'honest.manager'

function signingKey() {
  const key = process.env.JWT_SECRET
  if (!key || key.length < 32 || key === 'your-secret-key-change-this-in-prod') throw new Error('请配置独立的 JWT_SECRET（至少 32 个字符）')
  return new TextEncoder().encode(key)
}

export function signSession(user: Pick<User, 'id' | 'username' | 'role' | 'updatedAt'>, lifetime: number) {
  return new SignJWT({ id: user.id, username: user.username, role: user.role.toLowerCase(), version: user.updatedAt.getTime() })
    .setProtectedHeader({ alg: 'HS256' }).setIssuer(issuer).setAudience('manager').setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + lifetime).sign(signingKey())
}

export async function readSession(token?: string): Promise<(Session & { version: number }) | null> {
  if (!token) return null
  try {
    const { payload: p } = await jwtVerify(token, signingKey(), { issuer, audience: 'manager', algorithms: ['HS256'], requiredClaims: ['exp'] })
    if (typeof p.id !== 'number' || !Number.isSafeInteger(p.id) || typeof p.username !== 'string' ||
        typeof p.version !== 'number' || (p.role !== 'admin' && p.role !== 'editor')) return null
    return { id: p.id, username: p.username, role: p.role, version: p.version }
  } catch {
    return null
  }
}
