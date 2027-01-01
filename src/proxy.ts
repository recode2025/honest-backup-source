import { NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'
import { readSession } from './lib/session'

const localize = createMiddleware(routing)

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname !== '/manager' && !pathname.startsWith('/manager/')) return localize(request)
  if (pathname === '/manager/login') return NextResponse.next()

  const session = await readSession(request.cookies.get('admin_token')?.value)
  if (!session) return NextResponse.redirect(new URL('/manager/login', request.url))
  if (session.role === 'editor' && !['/manager/products', '/manager/media'].includes(pathname)) {
    return NextResponse.redirect(new URL('/manager/products', request.url))
  }
  if (pathname === '/manager') return NextResponse.redirect(new URL('/manager/dashboard', request.url))
  return NextResponse.next()
}

export const config = { matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'] }
