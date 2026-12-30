import fs from 'fs';
import path from 'path';
import type { MotionPresetItem, ProjectDocument, UserSettings } from '../src/shared/types.ts';
import { SYSTEM_PRESETS } from '../src/shared/presets.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: string;
  settings: UserSettings;
  createdAt: string;
}

export interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

const DATA_ROOT = path.resolve(process.cwd(), 'data');
const BACKUP_DIR = path.resolve(DATA_ROOT, 'backups');

const USERS_FILE = resolveDataFile('users.json');
const SESSIONS_FILE = resolveDataFile('sessions.json');
const PROJECTS_FILE = resolveDataFile('projects.json');
const PRESETS_FILE = resolveDataFile('presets.json');

function resolveDataFile(name: string): string {
  const resolved = path.resolve(DATA_ROOT, name);
  if (!resolved.startsWith(DATA_ROOT + path.sep)) {
    throw new Error('Invalid storage path.');
  }
  return resolved;
}

export function ensureDataDirs(): void {
  if (!fs.existsSync(DATA_ROOT)) {
    fs.mkdirSync(DATA_ROOT, { recursive: true });
  }
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) atomicWriteJson(USERS_FILE, []);
  if (!fs.existsSync(SESSIONS_FILE)) atomicWriteJson(SESSIONS_FILE, []);
  if (!fs.existsSync(PROJECTS_FILE)) atomicWriteJson(PROJECTS_FILE, []);
  if (!fs.existsSync(PRESETS_FILE)) atomicWriteJson(PRESETS_FILE, SYSTEM_PRESETS);
}

/**
 * Safely writes JSON using a temp file + rename swap and rotating backup copy.
