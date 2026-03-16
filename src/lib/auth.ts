import { SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';

// Lazy initialization to avoid throwing at module load time (breaks next build)
let _key: Uint8Array | null = null;

function getKey(): Uint8Array {
  if (_key) return _key;

  const SECRET_KEY = process.env.JWT_SECRET;

  if (!SECRET_KEY || SECRET_KEY === 'your-secret-key-change-this-in-prod') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET environment variable must be set in production!');
    } else {
      console.warn('⚠️  WARNING: JWT_SECRET not set. Using development fallback. DO NOT use in production!');
    }
  }

  _key = new TextEncoder().encode(SECRET_KEY || 'dev-fallback-key-insecure');
  return _key;
}

export async function signToken(payload: Record<string, unknown>, expiresIn: string | number = '24h') {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getKey());
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getKey());
    return payload;
  } catch {
    return null;
  }
}

export function getPayloadString(payload: JWTPayload | null, key: string): string | undefined {
  if (!payload) return undefined;
  const value = (payload as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : undefined;
}
