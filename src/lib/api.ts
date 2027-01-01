import { NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { currentUser } from './auth'
import { logOperation } from './audit'
import type { Session } from './session'

export type ById = { params: Promise<{ id: string }> }

export class ApiError extends Error {
  constructor(message: string, readonly status = 400, readonly code?: string) { super(message) }
}
export function requireValid(condition: unknown, message: string, status = 400, code?: string): asserts condition {
  if (!condition) throw new ApiError(message, status, code)
}

export async function run(operation: () => Promise<unknown>) {
  const headers = { 'Cache-Control': 'private, no-store' }
  try {
    const result = await operation()
    return result instanceof Response ? result : NextResponse.json(result, { headers })
  } catch (err) {
    let error = err
    if (err instanceof z.ZodError) {
      const issue = err.issues[0]
      error = new ApiError(issue?.code === 'custom' ? issue.message : '请检查必填项和输入格式', 400, 'input')
    } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') error = new ApiError('名称或标识已存在，请换一个', 409)
      if (err.code === 'P2025') error = new ApiError('记录已不存在，请刷新页面', 404)
      if (err.code === 'P2003') error = new ApiError('该记录仍有关联内容，请先解除关联', 409)
    }
    if (error instanceof ApiError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status, headers })
    console.error('Request failed', err instanceof Error ? err.name : 'Unknown error')
    return NextResponse.json({ error: '服务暂时不可用，请稍后再试' }, { status: 500, headers })
  }
}

export async function input<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  requireValid(Number(request.headers.get('content-length')) < 2 * 1024 * 1024, '请求过大', 413)
  const body = await request.json().catch(() => { throw new ApiError('请求格式不正确') })
  return schema.parse(body)
}

export async function idOf({ params }: ById) {
  return z.coerce.number().int().positive().max(2147483647).parse((await params).id)
}

export async function manager(editor = false) {
  const user = await currentUser()
  requireValid(user, '请先登录', 401)
  requireValid(editor || user.role === 'admin', '没有此操作权限', 403)
  return user
}

// Only named writes create audit entries. Never record request bodies, passwords or file contents.
export function manage(request: Request, action: string, operation: (user: Session) => Promise<unknown>, editor = false) {
  return run(async () => {
    const user = await manager(editor)
    const result = await operation(user)
    if (action) await logOperation({ action, operator: user.username, method: request.method, path: new URL(request.url).pathname, status: 200 })
    return result
  })
}
