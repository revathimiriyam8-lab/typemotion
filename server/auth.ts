import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { readSessions, readUsers, writeSessions, type StoredUser } from './jsonStore.ts';
import type { PublicUser } from '../src/shared/types.ts';

export const SESSION_COOKIE_NAME = 'typemotion_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    settings: user.settings,
    createdAt: user.createdAt,
  };
}

export function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const now = Date.now();
  const sessions = readSessions().filter((s) => new Date(s.expiresAt).getTime() > now);
  sessions.push({
    tokenHash,
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
  });
  writeSessions(sessions);
  return token;
}

export function revokeSession(token: string | null): void {
  if (!token) return;
  const tokenHash = hashToken(token);
  const sessions = readSessions().filter((s) => s.tokenHash !== tokenHash);
  writeSessions(sessions);
}

export function revokeAllUserSessions(userId: string): void {
  const sessions = readSessions().filter((s) => s.userId !== userId);
  writeSessions(sessions);
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

export function extractSessionToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const bearer = auth.slice(7).trim();
    if (bearer) return bearer;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || null;
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    String(req.headers['x-forwarded-proto'] || '').includes('https');
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (isHttps) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function verifyMutationOrigin(req: Request, res: Response, next: NextFunction): void {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    next();
    return;
  }
  if (req.headers.authorization?.startsWith('Bearer ')) {
    next();
    return;
  }
  if (req.headers['x-requested-with'] === 'TypeMotion') {
    next();
    return;
  }
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }
  try {
    const originHost = new URL(origin).host;
    const expectedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    if (originHost === expectedHost) {
      next();
      return;
    }
  } catch {
    // Reject malformed origin
  }
  res.status(403).json({ error: 'Cross origin request blocked.' });
}

export interface AuthedRequest extends Request {
  user?: StoredUser;
  sessionToken?: string;
}

export function getAuthenticatedUser(req: Request): { user: StoredUser; token: string } | null {
  const token = extractSessionToken(req);
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = Date.now();
  const session = readSessions().find(
    (s) => s.tokenHash === tokenHash && new Date(s.expiresAt).getTime() > now
  );
  if (!session) return null;
  const user = readUsers().find((u) => u.id === session.userId);
  if (!user) return null;
  return { user, token };
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const found = getAuthenticatedUser(req);
  if (!found) {
    res.status(401).json({ error: 'Sign in required to access this workspace.' });
    return;
  }
  req.user = found.user;
  req.sessionToken = found.token;
  next();
}
