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

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const [projRes, presetRes, storeRes] = await Promise.all([
          api.listProjects(),
          api.listPresets(),
          api.getStorageStatus(),
        ]);
        if (!active) return;
        setProjects(projRes.projects);
        setPresets(presetRes.presets);
        setStorageInfo(storeRes);
      } catch (err) {
        if (!active) return;
        onToast('error', err instanceof Error ? err.message : 'Could not load workspace.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [onToast]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (q && !p.title.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [projects, search, category]);

  const handleCreateBlank = async (aspectId?: string) => {
    if (creating) return;
    setCreating(true);
    try {
      const presetAspect =
        CANVAS_ASPECT_PRESETS.find((a) => a.id === (aspectId || user?.settings?.defaultAspect)) ||
        CANVAS_ASPECT_PRESETS[0];
      const { project } = await api.createProject({
        title: 'Untitled Composition',
        description: 'New kinetic typography canvas',
        category: presetAspect.height > presetAspect.width ? 'poster' : 'title',
        width: presetAspect.width,
        height: presetAspect.height,
        fps: user?.settings?.defaultFps || 30,
        duration: 4.5,
        loop: true,
        backgroundColor: '#171717',
        gridVisible: false,
        safeAreaVisible: false,
        layers: [
          makeLayer({
            id: `lyr_${Date.now()}_1`,
            name: 'Headline',
            text: 'Words in Motion',
            x: Math.round(presetAspect.width / 2),
            y: Math.round(presetAspect.height * 0.46),
            width: Math.round(presetAspect.width * 0.8),
            fontSize: Math.round(Math.min(presetAspect.width, presetAspect.height) * 0.13),
            fontFamily: 'Syne',
            fontWeight: 700,
            color: '#F5F0E8',
            preset: 'split-rise',
            startTime: 0.1,
            endTime: 4.5,
            enterDuration: 0.85,
          }),
          makeLayer({
            id: `lyr_${Date.now()}_2`,
            name: 'Subheading',
            text: 'Double click to edit text or animate on the timeline',
            x: Math.round(presetAspect.width / 2),
            y: Math.round(presetAspect.height * 0.62),
            width: Math.round(presetAspect.width * 0.68),
            fontSize: Math.max(20, Math.round(Math.min(presetAspect.width, presetAspect.height) * 0.036)),
            fontFamily: 'Manrope',
            fontWeight: 500,
            color: '#D9E86C',
            preset: 'fade',
            startTime: 0.6,
            endTime: 4.5,
            enterDuration: 0.7,
          }),
        ],
      });
      setProjects((prev) => [project, ...prev]);
      onOpenProject(project.id);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not create composition.');
    } finally {
      setCreating(false);
    }
  };

  const handleUseTemplate = async (tplId: string) => {
    const tpl = TEMPLATE_PROJECTS.find((t) => t.id === tplId);
    if (!tpl) return;
    setCreating(true);
    try {
      const { project } = await api.createProject({
        title: tpl.title,
        description: tpl.description,
        category: tpl.category,
        width: tpl.width,
        height: tpl.height,
        fps: tpl.fps,
        duration: tpl.duration,
        loop: tpl.loop,
        backgroundColor: tpl.backgroundColor,
        gridVisible: false,
        safeAreaVisible: false,
        layers: tpl.layers.map((l, idx) => ({
          ...l,
          id: `lyr_${Date.now()}_${idx}`,
        })),
      });
      setProjects((prev) => [project, ...prev]);
      onToast('success', `Created project from ${tpl.title}.`);
      onOpenProject(project.id);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not duplicate template.');
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const { project } = await api.duplicateProject(id);
      setProjects((prev) => [project, ...prev]);
      onToast('success', `Duplicated ${project.title}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Duplicate failed.');
    }
  };

  const handleToggleStar = async (proj: ProjectDocument) => {
    try {
      const { project } = await api.updateProject(proj.id, {
        ...proj,
        starred: !proj.starred,
      });
      setProjects((prev) => prev.map((p) => (p.id === project.id ? project : p)));
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      onToast('success', 'Project removed from your library.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

