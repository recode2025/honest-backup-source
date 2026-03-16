import { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { jwtVerify } from 'jose';

const intlMiddleware = createMiddleware(routing);

// Lazy initialization to avoid throwing at module load time (breaks next build)
let _key: Uint8Array | null = null;

function getKey(): Uint8Array {
  if (_key) return _key;
  const SECRET_KEY = process.env.JWT_SECRET;
  if (!SECRET_KEY || SECRET_KEY === 'your-secret-key-change-this-in-prod') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!');
    }
  }
  _key = new TextEncoder().encode(SECRET_KEY || 'dev-fallback-key-insecure');
  return _key;
}

async function verifyAuth(token: string) {
  try {
    const { payload } = await jwtVerify(token, getKey());
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Admin Route Protection
  if (pathname.startsWith('/manager')) {
    // Allow access to login page
    if (pathname === '/manager/login') {
      const token = request.cookies.get('admin_token')?.value;
      if (token) {
         const payload = await verifyAuth(token);
         if (payload && payload.role === 'admin') {
             return NextResponse.redirect(new URL('/manager/dashboard', request.url));
         }
      }
      return NextResponse.next();
    }

    const token = request.cookies.get('admin_token')?.value;
    
    if (!token) {
      return NextResponse.redirect(new URL('/manager/login', request.url));
    }

    const payload = await verifyAuth(token);
    if (!payload) {
      return NextResponse.redirect(new URL('/manager/login', request.url));
    }

    // RBAC Logic
    const role = payload.role as string;
    
    if (role === 'editor') {
        // Editors can only access /manager/products*
        if (!pathname.startsWith('/manager/products') && pathname !== '/manager/login') {
             // If they try to access root admin, redirect to products
             if (pathname === '/manager') {
                 return NextResponse.redirect(new URL('/manager/products', request.url));
             }
             // Otherwise redirect to products (or show 403, but redirect is friendlier)
             return NextResponse.redirect(new URL('/manager/products', request.url));
        }
    }
    // If role is not admin and not editor (should not happen based on login logic), block
    else if (role !== 'admin') {
        return NextResponse.redirect(new URL('/manager/login', request.url));
    }

    if (pathname === '/manager') {
      return NextResponse.redirect(new URL('/manager/dashboard', request.url));
    }

    return NextResponse.next();
  }

  // 2. Public Site (Internationalization)
  return intlMiddleware(request);
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/_next`, `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  // - … the ones starting with `/admin` or `/login` (to avoid redirects for these removed paths)
  matcher: ['/((?!api|_next|_vercel|admin|login|.*\\..*).*)']
};
