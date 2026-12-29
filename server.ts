import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { z } from 'zod';
import {
  ensureDataDirs,
  getStorageSummary,
  readPresets,
  readProjects,
  readUsers,
  writePresets,
  writeProjects,
  writeUsers,
} from './server/jsonStore.ts';
import {
  clearSessionCookie,
  createSession,
  getAuthenticatedUser,
  hashPassword,
  requireAuth,
  revokeAllUserSessions,
  revokeSession,
  setSessionCookie,
  toPublicUser,
  verifyMutationOrigin,
  verifyPassword,
  type AuthedRequest,
} from './server/auth.ts';
import { SYSTEM_PRESETS, TEMPLATE_PROJECTS } from './src/shared/presets.ts';
import type { MotionPresetItem, ProjectDocument } from './src/shared/types.ts';

ensureDataDirs();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '4mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

const settingsSchema = z.object({
  theme: z.enum(['dark', 'light']).optional(),
  autoSave: z.boolean().optional(),
  defaultFps: z.number().int().min(12).max(60).optional(),
  defaultAspect: z.string().min(2).max(16).optional(),
  snapToGrid: z.boolean().optional(),
});

const keyframeSchema = z.object({
  id: z.string().min(1).max(80),
  time: z.number().finite().min(0).max(120),
  value: z.number().finite(),
  easing: z.enum([
    'easeOutExpo',
    'easeOutCubic',
    'easeInOutCubic',
    'easeOutQuart',
    'easeOutBack',
    'easeOutBounce',
    'spring',
    'linear',
