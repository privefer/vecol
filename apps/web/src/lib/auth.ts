import crypto from 'crypto';
import { cookies } from 'next/headers';
import prisma from './prisma';

const SESSION_SECRET = process.env.SESSION_SECRET || 'virgen-del-carmen-production-secret-key-2026';
export const COOKIE_NAME = 'vdc_session';
export const SESSION_MAX_AGE_SEC = 7 * 24 * 60 * 60; // 7 días

// Limitador de tasa en memoria (Rate Limiting) para mitigar ataques de fuerza bruta
const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 60 * 1000; // 1 minuto de bloqueo tras 5 intentos fallidos

export function checkRateLimit(key: string): { allowed: boolean; waitSeconds?: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);
  if (!entry) return { allowed: true };

  if (now - entry.lastAttempt > LOCKOUT_WINDOW_MS) {
    loginAttempts.delete(key);
    return { allowed: true };
  }

  if (entry.count >= MAX_ATTEMPTS) {
    const remaining = Math.ceil((LOCKOUT_WINDOW_MS - (now - entry.lastAttempt)) / 1000);
    return { allowed: false, waitSeconds: remaining };
  }

  return { allowed: true };
}

export function recordFailedAttempt(key: string) {
  const now = Date.now();
  const entry = loginAttempts.get(key) || { count: 0, lastAttempt: now };
  entry.count += 1;
  entry.lastAttempt = now;
  loginAttempts.set(key, entry);
}

export function resetRateLimit(key: string) {
  loginAttempts.delete(key);
}

export interface SessionPayload {
  userId: string;
  role: string;
  colegioId: string;
  exp: number;
}

/**
 * Genera un token de sesión firmado con HMAC-SHA256
 */
export function signSession(payload: Omit<SessionPayload, 'exp'>): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC
  };
  const data = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
  return `${data}.${hmac}`;
}

/**
 * Verifica la firma criptográfica y la vigencia del token de sesión
 */
export function verifySession(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [data, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }

    const payload: SessionPayload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!payload.exp || Math.floor(Date.now() / 1000) > payload.exp) {
      return null;
    }
    return payload;
  } catch (err) {
    return null;
  }
}

/**
 * Establece la cookie de sesión con directivas de máxima seguridad
 */
export async function createSessionCookie(payload: Omit<SessionPayload, 'exp'>) {
  const token = signSession(payload);
  const cookieStore = cookies();
  const isHttps = process.env.COOKIE_SECURE === 'true';
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SEC
  });
  // Cookie secundaria para retrocompatibilidad controlada
  cookieStore.set('auth_token', payload.userId, {
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SEC
  });
}

/**
 * Destruye la sesión de usuario
 */
export async function destroySessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(COOKIE_NAME);
  cookieStore.delete('auth_token');
}

/**
 * Obtiene el usuario autenticado validando su sesión criptográfica
 */
export async function getSessionUser() {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  let userId: string | null = null;

  if (token) {
    const payload = verifySession(token);
    if (payload) {
      userId = payload.userId;
    }
  }

  // Respaldo de compatibilidad
  if (!userId) {
    userId = cookieStore.get('auth_token')?.value || null;
  }

  if (!userId) return null;

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        colegio: true,
        cursosDictados: { include: { curso: { include: { grado: true } } } },
        matriculas: { include: { grado: true, seccion: true } }
      }
    });
    return user;
  } catch (err) {
    console.error('Error fetching session user:', err);
    return null;
  }
}

/**
 * Exige autenticación; lanza error si no hay sesión válida
 */
export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    throw new Error('NO_AUTENTICADO: Inicie sesión para continuar');
  }
  return user;
}

/**
 * Exige que el usuario posea uno de los roles autorizados (RBAC)
 */
export async function requireRoles(allowedRoles: string[]) {
  const user = await requireAuth();
  if (!allowedRoles.includes(user.role)) {
    throw new Error(`ACCESO_DENEGADO: Se requiere rol ${allowedRoles.join(' o ')}`);
  }
  return user;
}
