import { NextRequest, NextResponse } from "next/server"
import createMiddleware from "next-intl/middleware"
import { routing } from "./i18n/routing"
import { afterLogin, loginPage } from "./lib/manager-destination"
import { validateSession } from "./lib/session"
import { isPublicUpload } from "./lib/public-upload"

const intlMiddleware = createMiddleware(routing)

async function route(request: NextRequest) {
  const { pathname } = request.nextUrl
  const redirect = (path: string) => NextResponse.redirect(new URL(path, request.url))
  const next = () => NextResponse.next({ request: { headers: request.headers } })

  if (pathname === "/debug-upload") return redirect("/manager/settings/upload")
  if (pathname !== "/manager" && !pathname.startsWith("/manager/")) {
    return intlMiddleware(request)
  }

  const token = request.cookies.get("admin_token")?.value
  const session = token ? await validateSession(token) : null
  if (!session) return pathname === "/manager/login" ? next() : redirect(loginPage(pathname, request.nextUrl.searchParams))
  if (session.role === "editor") {
    return pathname === "/manager/products" || pathname.startsWith("/manager/products/")
      ? next() : redirect("/manager/products")
  }
  if (pathname === "/manager/login") return redirect(afterLogin(session.role, request.nextUrl.searchParams))
  if (pathname === "/manager") return redirect("/manager/dashboard")
  return next()
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === "/uploads" || pathname.startsWith("/uploads/")) {
    return await isPublicUpload(pathname.slice("/uploads/".length))
      ? NextResponse.next()
      : new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const dev = process.env.NODE_ENV !== "production"
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'" + (dev ? " 'unsafe-eval'" : ""),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:" + (dev ? " http:" : ""),
    "connect-src 'self'" + (dev ? " ws: wss:" : ""),
    "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join("; ")

  // Both the renderer and the browser need the same per-request policy.
  request.headers.set("Content-Security-Policy", policy)
  request.headers.set("x-nonce", nonce)
  const response = await route(request)
  response.headers.set("Content-Security-Policy", policy)
  response.headers.set("Cache-Control", "private, no-store")
  return response
}

export const config = {
  matcher: ["/uploads/:path*", "/((?!api|_next|_vercel|admin|login|.*\\..*).*)"],
}
