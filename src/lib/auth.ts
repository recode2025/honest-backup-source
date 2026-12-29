import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { EncryptJWT, jwtDecrypt, SignJWT, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';

const runtime = globalThis as typeof globalThis & {
  localSessionSecret?: Uint8Array;
  spentChallenges?: Map<string, number>;
};

// Read lazily so that a production image can be built without runtime secrets.
function getKey() {
  const secret = process.env.JWT_SECRET;
  if (secret && Buffer.byteLength(secret.trim()) >= 32 && secret !== 'your-secret-key-change-this-in-prod') {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be at least 32 random bytes');
  return runtime.localSessionSecret ??= randomBytes(32);
}

export function signToken(payload: Record<string, unknown>, expiresIn: string = '24h') {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setAudience('honest-manager')
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getKey());
}

export async function verifyManager(token: string) {
  try {
    const { payload } = await jwtVerify(token, getKey(), {
      audience: 'honest-manager', algorithms: ['HS256'], requiredClaims: ['iat', 'exp'], maxTokenAge: '7d',
    });
    return payload.role === 'admin' || payload.role === 'editor' ? payload : null;
  } catch {
    return null;
  }
}

function captchaKey() {
  return createHash('sha256').update('honest:captcha:v1:').update(getKey()).digest();
}

export function createCaptchaToken(answer: string) {
  return new EncryptJWT({ answer: answer.toLowerCase() })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setAudience('captcha')
    .setJti(randomUUID())
    .setIssuedAt()
    .setExpirationTime('5m')
    .encrypt(captchaKey());
}

export type Attachment = { name: string; url: string; type: string };

export function issueAttachment(file: Attachment) {
  return new SignJWT(file).setProtectedHeader({ alg: 'HS256' })
    .setAudience('inquiry-upload').setIssuedAt().setExpirationTime('4h').sign(getKey());
}

export async function readAttachments(receipts: unknown): Promise<Attachment[] | null> {
  if (receipts === undefined) return [];
  if (!Array.isArray(receipts) || receipts.length > 10) return null;
  const files: Attachment[] = [];
  try {
    for (const receipt of receipts) {
      if (typeof receipt !== 'string' || receipt.length > 3072) return null;
      const { payload } = await jwtVerify(receipt, getKey(), {
        audience: 'inquiry-upload', algorithms: ['HS256'], requiredClaims: ['exp', 'iat'], maxTokenAge: '4h',
      });
      const { name, url, type } = payload;
      if (typeof name !== 'string' || typeof url !== 'string' || typeof type !== 'string' ||
          !url.startsWith('/api/inquiry-files/') || files.some(file => file.url === url)) return null;
      files.push({ name, url, type });
    }
    return files;
  } catch {
    return null;
  }
}

export async function matchesCaptcha(token: unknown, input: unknown) {
  if (typeof token !== 'string' || token.length > 2048 || typeof input !== 'string' || !input.trim()) return false;
  try {
    const { payload } = await jwtDecrypt(token, captchaKey(), {
      audience: 'captcha', keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
      requiredClaims: ['iat', 'exp', 'jti'], maxTokenAge: '5m',
    });
    if (!payload.jti || !payload.exp) return false;
    const spent = runtime.spentChallenges ??= new Map<string, number>();
    const now = Date.now();
    for (const [id, expires] of spent) {
      if (expires <= now) spent.delete(id);
    }
    if (spent.has(payload.jti) || spent.size >= 10000) return false;
    spent.set(payload.jti, payload.exp * 1000);
    return payload.answer === input.trim().toLowerCase();
  } catch {
    return false;
  }
}

export function getPayloadString(payload: JWTPayload | null, key: string): string | undefined {
  const value = payload?.[key];
  return typeof value === 'string' ? value : undefined;
}
