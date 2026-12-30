import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Copy,
  DownloadSimple,
  FolderOpen,
  Gear,
  MagnifyingGlass,
  Plus,
  SignOut,
  SlidersHorizontal,
  Sparkle,
  Star,
  Trash,
  UploadSimple,
  List,
  X,
} from '@phosphor-icons/react';
import { api } from '../lib/api.ts';
import { useAuth } from '../lib/useAuth.tsx';
import { CompositionPreview } from '../components/CompositionPreview.tsx';
import { makeLayer, TEMPLATE_PROJECTS } from '../shared/presets.ts';
import { exportProjectToJSON } from '../shared/exporters.ts';
import {
  CANVAS_ASPECT_PRESETS,
  type MotionPresetItem,
  type ProjectCategory,
  type ProjectDocument,
} from '../shared/types.ts';

type DashTab = 'projects' | 'templates' | 'presets' | 'settings';

interface DashboardPageProps {
  onOpenProject: (projectId: string) => void;
  onNavigate: (path: string) => void;
  onToast: (tone: 'info' | 'success' | 'error', text: string) => void;
  initialTab?: DashTab;
}

const CATEGORIES: { id: 'all' | ProjectCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'poster', label: 'Poster' },
  { id: 'title', label: 'Title' },
  { id: 'quote', label: 'Quote' },
  { id: 'social', label: 'Social' },
  { id: 'sequence', label: 'Sequence' },
];

export function DashboardPage({
  onOpenProject,
  onNavigate,
  onToast,
  initialTab = 'projects',
}: DashboardPageProps) {
  const { user, logout, updateProfile } = useAuth();
  const [tab, setTab] = useState<DashTab>(initialTab);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [projects, setProjects] = useState<ProjectDocument[]>([]);
  const [presets, setPresets] = useState<MotionPresetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | ProjectCategory>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Settings form state
  const [profileName, setProfileName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [storageInfo, setStorageInfo] = useState<{
    dataDirectory: string;
    usersCount: number;
    projectsCount: number;
    presetsCount: number;
    backupsCount: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setProfileName(user?.name || '');
  }, [user?.name]);

