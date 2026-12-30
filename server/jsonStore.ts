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
 */
function atomicWriteJson<T>(filePath: string, data: T): void {
  const serialized = JSON.stringify(data, null, 2);
  JSON.parse(serialized);

  const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, serialized, 'utf-8');

  if (fs.existsSync(filePath)) {
    const base = path.basename(filePath, '.json');
    const bakPath = path.resolve(BACKUP_DIR, `${base}.bak.json`);
    if (bakPath.startsWith(BACKUP_DIR + path.sep)) {
      try {
        fs.copyFileSync(filePath, bakPath);
      } catch {
        // Ignore transient backup copy lock
      }
    }
  }

  fs.renameSync(tmpPath, filePath);
}

/**
 * Safely reads JSON with automatic recovery from backup if primary JSON is corrupted.
 */
function safeReadJson<T>(filePath: string, fallback: T): T {
  const tryParse = (target: string): T | null => {
    try {
      if (!fs.existsSync(target)) return null;
      const raw = fs.readFileSync(target, 'utf-8');
      if (!raw.trim()) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  };

  const primary = tryParse(filePath);
  if (primary !== null) return primary;

  const base = path.basename(filePath, '.json');
  const bakPath = path.resolve(BACKUP_DIR, `${base}.bak.json`);
  if (bakPath.startsWith(BACKUP_DIR + path.sep)) {
    const recovered = tryParse(bakPath);
    if (recovered !== null) {
      atomicWriteJson(filePath, recovered);
      return recovered;
    }
  }

  atomicWriteJson(filePath, fallback);
  return fallback;
}

export function readUsers(): StoredUser[] {
  const data = safeReadJson<StoredUser[]>(USERS_FILE, []);
  return Array.isArray(data) ? data : [];
}
export function writeUsers(users: StoredUser[]): void {
  atomicWriteJson(USERS_FILE, users);
}

export function readSessions(): StoredSession[] {
  const data = safeReadJson<StoredSession[]>(SESSIONS_FILE, []);
  return Array.isArray(data) ? data : [];
}
export function writeSessions(sessions: StoredSession[]): void {
  atomicWriteJson(SESSIONS_FILE, sessions);
}

export function readProjects(): ProjectDocument[] {
  const data = safeReadJson<ProjectDocument[]>(PROJECTS_FILE, []);
  return Array.isArray(data) ? data : [];
}
export function writeProjects(projects: ProjectDocument[]): void {
  atomicWriteJson(PROJECTS_FILE, projects);
}

export function readPresets(): MotionPresetItem[] {
  const data = safeReadJson<MotionPresetItem[]>(PRESETS_FILE, SYSTEM_PRESETS);
  if (!Array.isArray(data) || data.length === 0) {
    atomicWriteJson(PRESETS_FILE, SYSTEM_PRESETS);
    return SYSTEM_PRESETS;
  }
  return data;
}
export function writePresets(presets: MotionPresetItem[]): void {
  atomicWriteJson(PRESETS_FILE, presets);
}

export function getStorageSummary(): {
  dataDirectory: string;
  usersCount: number;
  projectsCount: number;
  presetsCount: number;
  backupsCount: number;
} {
  ensureDataDirs();
  const backups = fs.existsSync(BACKUP_DIR)
    ? fs.readdirSync(BACKUP_DIR).filter((f) => f.endsWith('.json'))
    : [];
  return {
    dataDirectory: 'data/',
    usersCount: readUsers().length,
    projectsCount: readProjects().length,
    presetsCount: readPresets().length,
    backupsCount: backups.length,
  };
}
