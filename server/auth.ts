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
