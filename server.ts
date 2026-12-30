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
  title: z.string().trim().min(1).max(120),
  description: z.string().max(400).default(''),
  category: z.enum(['poster', 'quote', 'title', 'social', 'sequence']).default('poster'),
  width: z.number().int().min(200).max(3840).default(1280),
  height: z.number().int().min(200).max(3840).default(720),
  fps: z.number().int().min(12).max(60).default(30),
  duration: z.number().finite().min(0.5).max(60).default(4.5),
  loop: z.boolean().default(true),
  backgroundColor: z.string().max(40).default('#171717'),
  gridVisible: z.boolean().default(false),
  safeAreaVisible: z.boolean().default(false),
  starred: z.boolean().optional(),
  layers: z.array(textLayerSchema).max(60),
});

const presetInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(240).default(''),
  category: z.enum(['entrance', 'kinetic', 'emphasis', 'editorial']).default('kinetic'),
  preset: textLayerSchema.shape.preset,
  enterDuration: z.number().finite().min(0.05).max(20),
  exitPreset: textLayerSchema.shape.exitPreset,
  exitDuration: z.number().finite().min(0.05).max(20),
  easing: textLayerSchema.shape.easing,
  stagger: z.number().finite().min(0).max(1),
  waveAmplitude: z.number().finite().min(0).max(160),
  waveFrequency: z.number().finite().min(0.1).max(10),
  clipReveal: textLayerSchema.shape.clipReveal.optional(),
  keyframes: z.record(z.string(), z.array(keyframeSchema)).optional(),
});

app.use('/api', verifyMutationOrigin);

function createStarterProjectsForUser(userId: string): ProjectDocument[] {
  const now = new Date().toISOString();
  return TEMPLATE_PROJECTS.slice(0, 3).map((tpl, idx) => ({
    ...tpl,
    id: `proj_${crypto.randomUUID()}`,
    ownerId: userId,
    starred: idx === 0,
    layers: tpl.layers.map((layer) => ({
      ...layer,
      id: `lyr_${crypto.randomUUID()}`,
    })),
    createdAt: now,
    updatedAt: now,
  }));
}

app.get('/api/templates', (_req, res) => {
  res.json({ templates: TEMPLATE_PROJECTS });
});

app.get('/api/storage/status', requireAuth, (_req, res) => {
  res.json(getStorageSummary());
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const found = getAuthenticatedUser(req);
  if (!found) {
    res.json({ user: null });
    return;
  }
  res.json({ user: toPublicUser(found.user) });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration details.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const users = readUsers();
  if (users.some((u) => u.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.password);
  const newUser = {
    id: `usr_${crypto.randomUUID()}`,
    name: parsed.data.name,
    email,
    passwordHash: hash,
    salt,
    role: 'creator',
    settings: {
      theme: 'dark' as const,
      autoSave: true,
      defaultFps: 30,
      defaultAspect: '16:9',
      snapToGrid: true,
    },
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  writeUsers(users);

  const projects = readProjects();
  const starters = createStarterProjectsForUser(newUser.id);
  writeProjects([...starters, ...projects]);

  const token = createSession(newUser.id);
  setSessionCookie(req, res, token);

  res.status(201).json({ user: toPublicUser(newUser) });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login details.' });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const user = readUsers().find((u) => u.email === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash, user.salt)) {
    res.status(401).json({ error: 'Email or password did not match.' });
    return;
  }
  const token = createSession(user.id);
  setSessionCookie(req, res, token);
  res.json({ user: toPublicUser(user) });
});

app.post('/api/auth/logout', (req: AuthedRequest, res: Response) => {
  const found = getAuthenticatedUser(req);
  if (found) {
    revokeSession(found.token);
  }
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    settings: settingsSchema.optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update.' });
    return;
  }
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (parsed.data.name) {
    users[idx].name = parsed.data.name;
  }
  if (parsed.data.settings) {
    users[idx].settings = {
      ...users[idx].settings,
      ...parsed.data.settings,
    };
  }
  writeUsers(users);
  res.json({ user: toPublicUser(users[idx]) });
});

app.post('/api/auth/password', requireAuth, (req: AuthedRequest, res: Response) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password change.' });
    return;
  }
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === req.user!.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (!verifyPassword(parsed.data.currentPassword, users[idx].passwordHash, users[idx].salt)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  const { hash, salt } = hashPassword(parsed.data.newPassword);
  users[idx].passwordHash = hash;
  users[idx].salt = salt;
  writeUsers(users);

  revokeAllUserSessions(users[idx].id);
  const newToken = createSession(users[idx].id);
  setSessionCookie(req, res, newToken);
  res.json({ ok: true });
});

app.get('/api/projects', requireAuth, (req: AuthedRequest, res: Response) => {
  const list = readProjects()
    .filter((p) => p.ownerId === req.user!.id)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  res.json({ projects: list });
});

app.get('/api/projects/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const project = readProjects().find(
    (p) => p.id === req.params.id && p.ownerId === req.user!.id
  );
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  res.json({ project });
});

app.post('/api/projects', requireAuth, (req: AuthedRequest, res: Response) => {
  const parsed = projectInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data.' });
    return;
  }
  const now = new Date().toISOString();
  const project: ProjectDocument = {
    id: `proj_${crypto.randomUUID()}`,
    ownerId: req.user!.id,
    ...parsed.data,
    layers: parsed.data.layers.map((layer) => ({
      ...layer,
      keyframes: layer.keyframes as ProjectDocument['layers'][number]['keyframes'],
    })),
    createdAt: now,
    updatedAt: now,
  };
  const projects = readProjects();
  projects.unshift(project);
  writeProjects(projects);
  res.status(201).json({ project });
});

app.put('/api/projects/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const parsed = projectInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid project data.' });
    return;
  }
  const projects = readProjects();
  const idx = projects.findIndex(
    (p) => p.id === req.params.id && p.ownerId === req.user!.id
  );
  if (idx === -1) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const updated: ProjectDocument = {
    ...projects[idx],
    ...parsed.data,
    layers: parsed.data.layers.map((layer) => ({
      ...layer,
      keyframes: layer.keyframes as ProjectDocument['layers'][number]['keyframes'],
    })),
    id: projects[idx].id,
    ownerId: projects[idx].ownerId,
    createdAt: projects[idx].createdAt,
    updatedAt: new Date().toISOString(),
  };
  projects[idx] = updated;
  writeProjects(projects);
  res.json({ project: updated });
});

app.post('/api/projects/:id/duplicate', requireAuth, (req: AuthedRequest, res: Response) => {
  const projects = readProjects();
  const source = projects.find(
    (p) => p.id === req.params.id && p.ownerId === req.user!.id
  );
  if (!source) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  const now = new Date().toISOString();
  const copy: ProjectDocument = {
    ...source,
    id: `proj_${crypto.randomUUID()}`,
    title: `${source.title} Copy`,
    starred: false,
    layers: source.layers.map((l) => ({
      ...l,
      id: `lyr_${crypto.randomUUID()}`,
    })),
    createdAt: now,
    updatedAt: now,
  };
  projects.unshift(copy);
  writeProjects(projects);
  res.status(201).json({ project: copy });
});

app.delete('/api/projects/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const projects = readProjects();
  const filtered = projects.filter(
    (p) => !(p.id === req.params.id && p.ownerId === req.user!.id)
  );
  if (filtered.length === projects.length) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  writeProjects(filtered);
  res.json({ ok: true });
});

app.get('/api/presets', requireAuth, (req: AuthedRequest, res: Response) => {
  const all = readPresets();
  const visible = all.filter((p) => p.ownerId === 'system' || p.ownerId === req.user!.id);
  res.json({ presets: visible.length > 0 ? visible : SYSTEM_PRESETS });
});

app.post('/api/presets', requireAuth, (req: AuthedRequest, res: Response) => {
  const parsed = presetInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid preset details.' });
    return;
  }
  const preset: MotionPresetItem = {
    id: `preset_${crypto.randomUUID()}`,
    ownerId: req.user!.id,
    ...parsed.data,
    keyframes: parsed.data.keyframes as MotionPresetItem['keyframes'],
    createdAt: new Date().toISOString(),
  };
  const all = readPresets();
  all.push(preset);
  writePresets(all);
  res.status(201).json({ preset });
});

app.delete('/api/presets/:id', requireAuth, (req: AuthedRequest, res: Response) => {
  const all = readPresets();
  const target = all.find((p) => p.id === req.params.id);
  if (!target || target.ownerId !== req.user!.id) {
    res.status(404).json({ error: 'Custom preset not found.' });
    return;
  }
  writePresets(all.filter((p) => p.id !== req.params.id));
  res.json({ ok: true });
});

app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function start(): Promise<void> {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TypeMotion server listening on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
