import type { MotionPresetItem, ProjectDocument, PublicUser, UserSettings } from '../shared/types.ts';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'TypeMotion',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Request failed. Please try again.');
  }
  return data as T;
}

export const api = {
  getMe: () => request<{ user: PublicUser | null }>('/api/auth/me'),
  register: (payload: { name: string; email: string; password: string }) =>
    request<{ user: PublicUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    request<{ user: PublicUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  updateProfile: (payload: { name?: string; settings?: Partial<UserSettings> }) =>
    request<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    request<{ ok: boolean }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTemplates: () =>
    request<{ templates: Omit<ProjectDocument, 'ownerId' | 'createdAt' | 'updatedAt'>[] }>(
      '/api/templates'
    ),
  getStorageStatus: () =>
    request<{
      dataDirectory: string;
      usersCount: number;
      projectsCount: number;
      presetsCount: number;
      backupsCount: number;
    }>('/api/storage/status'),

  listProjects: () => request<{ projects: ProjectDocument[] }>('/api/projects'),
  getProject: (id: string) => request<{ project: ProjectDocument }>(`/api/projects/${id}`),
  createProject: (project: Partial<ProjectDocument>) =>
    request<{ project: ProjectDocument }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(project),
    }),
  updateProject: (id: string, project: Partial<ProjectDocument>) =>
    request<{ project: ProjectDocument }>(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(project),
    }),
  duplicateProject: (id: string) =>
    request<{ project: ProjectDocument }>(`/api/projects/${id}/duplicate`, {
      method: 'POST',
    }),
  deleteProject: (id: string) =>
    request<{ ok: boolean }>(`/api/projects/${id}`, { method: 'DELETE' }),

  listPresets: () => request<{ presets: MotionPresetItem[] }>('/api/presets'),
  createPreset: (preset: Omit<MotionPresetItem, 'id' | 'ownerId' | 'createdAt'>) =>
    request<{ preset: MotionPresetItem }>('/api/presets', {
      method: 'POST',
      body: JSON.stringify(preset),
    }),
  deletePreset: (id: string) =>
    request<{ ok: boolean }>(`/api/presets/${id}`, { method: 'DELETE' }),
};
