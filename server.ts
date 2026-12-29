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
  ]),
});

const textLayerSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  text: z.string().max(4000),
  visible: z.boolean(),
  locked: z.boolean(),
  x: z.number().finite(),
  y: z.number().finite(),
  width: z.number().finite().min(20).max(6000),
  rotation: z.number().finite().min(-3600).max(3600),
  scaleX: z.number().finite().min(0.05).max(10),
  scaleY: z.number().finite().min(0.05).max(10),
  opacity: z.number().finite().min(0).max(1),
  fontFamily: z.string().min(1).max(80),
  fontSize: z.number().finite().min(6).max(600),
  fontWeight: z.number().int().min(100).max(900),
  lineHeight: z.number().finite().min(0.5).max(4),
  letterSpacing: z.number().finite().min(-0.5).max(1),
  textAlign: z.enum(['left', 'center', 'right']),
  textTransform: z.enum(['none', 'uppercase', 'lowercase', 'capitalize']),
  color: z.string().max(40),
  backgroundColor: z.string().max(40),
  backgroundPadding: z.number().finite().min(0).max(160),
  strokeColor: z.string().max(40),
  strokeWidth: z.number().finite().min(0).max(40),
  shadowColor: z.string().max(60),
  shadowBlur: z.number().finite().min(0).max(120),
  shadowOffsetX: z.number().finite().min(-200).max(200),
  shadowOffsetY: z.number().finite().min(-200).max(200),
  blur: z.number().finite().min(0).max(80),
  skewX: z.number().finite().min(-60).max(60),
  skewY: z.number().finite().min(-60).max(60),
  clipReveal: z.enum(['none', 'bottom', 'top', 'left', 'right', 'center']),
  blendMode: z.enum(['normal', 'screen', 'multiply', 'difference']),
  startTime: z.number().finite().min(0).max(120),
  endTime: z.number().finite().min(0.05).max(120),
  preset: z.enum([
    'none',
    'fade',
    'slide-up',
    'slide-down',
    'slide-left',
    'slide-right',
    'scale-pop',
    'rotate-in',
    'reveal-wipe',
    'bounce',
    'wave',
    'typewriter',
    'blur-in',
    'split-rise',
    'custom',
  ]),
  enterDuration: z.number().finite().min(0.05).max(30),
  exitPreset: z.enum(['none', 'fade', 'slide-up', 'slide-down', 'scale-out', 'blur-out']),
  exitDuration: z.number().finite().min(0.05).max(30),
  easing: z.enum([
    'easeOutExpo',
    'easeOutCubic',
    'easeInOutCubic',
    'easeOutQuart',
    'easeOutBack',
    'easeOutBounce',
    'spring',
    'linear',
  ]),
  stagger: z.number().finite().min(0).max(1),
  waveAmplitude: z.number().finite().min(0).max(160),
  waveFrequency: z.number().finite().min(0.1).max(10),
  keyframes: z.record(z.string(), z.array(keyframeSchema)).default({}),
});

const projectInputSchema = z.object({
