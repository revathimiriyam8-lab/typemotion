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

  const handleImportJSON = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ProjectDocument>;
      if (!parsed || !Array.isArray(parsed.layers)) {
        throw new Error('File does not contain valid TypeMotion layer data.');
      }
      const { project } = await api.createProject({
        title: parsed.title || file.name.replace(/\.json$/i, ''),
        description: parsed.description || 'Imported project',
        category: parsed.category || 'poster',
        width: parsed.width || 1280,
        height: parsed.height || 720,
        fps: parsed.fps || 30,
        duration: parsed.duration || 4.5,
        loop: parsed.loop ?? true,
        backgroundColor: parsed.backgroundColor || '#171717',
        gridVisible: Boolean(parsed.gridVisible),
        safeAreaVisible: Boolean(parsed.safeAreaVisible),
        layers: parsed.layers,
      });
      setProjects((prev) => [project, ...prev]);
      onToast('success', `Imported ${project.title}.`);
      onOpenProject(project.id);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Import failed. Check the JSON format.');
    }
  };

  const handleDeletePreset = async (id: string) => {
    try {
      await api.deletePreset(id);
      setPresets((prev) => prev.filter((p) => p.id !== id));
      onToast('success', 'Custom preset deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not delete preset.');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (profileName.trim().length < 2) {
      onToast('error', 'Name must be at least 2 characters.');
      return;
    }
    try {
      await updateProfile({ name: profileName.trim() });
      onToast('success', 'Profile name updated.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not save profile.');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || newPassword.length < 8) {
      onToast('error', 'Enter your current password and a new password of at least 8 characters.');
      return;
    }
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      onToast('success', 'Password updated and session refreshed.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not change password.');
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('/');
  };

  const navItems: { id: DashTab; label: string; icon: React.ReactNode }[] = [
    { id: 'projects', label: 'Projects', icon: <FolderOpen size={18} /> },
    { id: 'templates', label: 'Templates', icon: <Sparkle size={18} /> },
    { id: 'presets', label: 'Presets', icon: <SlidersHorizontal size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Gear size={18} /> },
  ];

  const presetPreviewDoc = (preset: MotionPresetItem): ProjectDocument => ({
    id: preset.id,
    ownerId: preset.ownerId,
    title: preset.name,
    description: preset.description,
    category: 'title',
    width: 640,
    height: 360,
    fps: 30,
    duration: 3.4,
    loop: true,
    backgroundColor: '#131209',
    gridVisible: false,
    safeAreaVisible: false,
    createdAt: '',
    updatedAt: '',
    layers: [
      makeLayer({
        id: `pv_${preset.id}`,
        name: 'Sample',
        text: 'MOTION',
        x: 320,
        y: 180,
        width: 560,
        fontFamily: 'Syne',
        fontSize: 82,
        fontWeight: 700,
        color: '#F5F0E8',
        startTime: 0.1,
        endTime: 3.4,
        preset: preset.preset,
        enterDuration: preset.enterDuration,
        exitPreset: preset.exitPreset,
        exitDuration: preset.exitDuration,
        easing: preset.easing,
        stagger: preset.stagger,
        waveAmplitude: preset.waveAmplitude,
        waveFrequency: preset.waveFrequency,
        clipReveal: preset.clipReveal || 'none',
        keyframes: preset.keyframes || {},
      }),
    ],
  });

  return (
    <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col justify-between border-r border-[#313131] bg-[#1F1F1F] p-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="title-2 font-semibold text-[#F5F0E8] px-3 py-2 cursor-pointer text-left w-full"
          >
            TypeMotion
          </button>

          <nav aria-label="Workspace" className="mt-6 flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg body-5 motion-color cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#272727] text-[#D9E86C]'
                    : 'text-[#C8C3B9] hover:text-[#F5F0E8] hover:bg-[#272727]/60'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-[#313131] flex flex-col gap-3">
          <div className="px-3">
            <p className="body-5 text-[#F5F0E8] truncate">{user?.name}</p>
            <p className="caption-5 text-[#969188] truncate">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 rounded-lg body-6 text-[#C8C3B9] hover:text-[#F5F0E8] hover:bg-[#272727] motion-color cursor-pointer"
          >
            <SignOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 px-4 sm:px-8 py-4 border-b border-[#313131] bg-[#181818]">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label="Toggle workspace navigation"
              className="md:hidden w-10 h-10 rounded-lg border border-[#313131] flex items-center justify-center text-[#F5F0E8] cursor-pointer"
            >
              {mobileMenu ? <X size={18} /> : <List size={18} />}
            </button>
            <h1 className="heading-5 text-[#F5F0E8] truncate capitalize">{tab}</h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJSON}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hidden sm:inline-flex items-center gap-2 button-sm px-3 py-2 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] hover:bg-[#272727] motion-color cursor-pointer whitespace-nowrap"
            >
              <UploadSimple size={16} />
              Import JSON
            </button>
            <button
              type="button"
              disabled={creating}
              onClick={() => handleCreateBlank()}
              className="inline-flex items-center gap-2 button-sm btn-press px-3 py-2 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] motion-color cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Plus size={16} weight="bold" />
              New composition
            </button>
          </div>
        </header>

        {/* Mobile nav drawer */}
        {mobileMenu && (
          <nav className="md:hidden border-b border-[#313131] bg-[#1F1F1F] p-4 flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setMobileMenu(false);
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg body-5 cursor-pointer ${
                  tab === item.id ? 'bg-[#272727] text-[#D9E86C]' : 'text-[#C8C3B9]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg body-5 text-[#F27C7C] cursor-pointer mt-2 border-t border-[#313131] pt-3"
            >
              <SignOut size={16} />
              Sign out
            </button>
          </nav>
        )}

        <main id="main-content" className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">
          {tab === 'projects' && (
            <div>
              {/* Filter bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#1F1F1F] border border-[#313131]">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={`button-xsm px-3 py-1.5 rounded-lg motion-color cursor-pointer ${
                        category === cat.id
                          ? 'bg-[#F5F0E8] text-[#171717]'
                          : 'text-[#C8C3B9] hover:text-[#F5F0E8]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <MagnifyingGlass
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#969188]"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search projects"
                    aria-label="Search projects"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] placeholder:text-[#6B665D] body-6 focus:border-[#D9E86C] focus:outline-none"
                  />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-3 animate-pulse"
                    >
                      <div className="aspect-video rounded-xl bg-[#272727]" />
                      <div className="h-4 w-2/3 bg-[#272727] rounded mt-4" />
                      <div className="h-3 w-1/2 bg-[#272727] rounded mt-2" />
                    </div>
                  ))}
                </div>
              ) : filteredProjects.length === 0 ? (
                <div className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-12 text-center">
                  <p className="heading-5 text-[#F5F0E8]">No compositions found</p>
                  <p className="body-6 text-[#C8C3B9] mt-2">
                    {projects.length === 0
                      ? 'Create a fresh canvas or pick a starter template to animate your first headline.'
                      : 'Try clearing your search or switching category filters.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCreateBlank()}
                    className="button-sm mt-6 px-4 py-2 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] cursor-pointer"
                  >
                    Create first project
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProjects.map((proj) => (
                    <article
                      key={proj.id}
                      className="rounded-2xl border border-[#313131] bg-[#1F1F1F] hover:border-[#575757] p-3 motion-color flex flex-col gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj.id)}
                        className="rounded-xl overflow-hidden bg-[#131209] aspect-video w-full cursor-pointer text-left"
                      >
                        <CompositionPreview
                          project={proj}
                          autoPlay={false}
                          playOnHover={true}
                          staticTime={Math.min(1.6, proj.duration * 0.5)}
                        />
                      </button>

                      <div className="flex items-start justify-between gap-2 px-1">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj.id)}
                          className="text-left min-w-0 cursor-pointer"
                        >
                          <h2 className="title-4 text-[#F5F0E8] truncate hover:text-[#D9E86C] motion-color">
                            {proj.title}
                          </h2>
                          <p className="caption-5 text-[#969188] font-mono-num mt-0.5">
                            {proj.category} · {proj.width}x{proj.height} · {proj.duration}s
                          </p>
                        </button>
                        <button
                          type="button"
                          aria-label={proj.starred ? 'Remove from favorites' : 'Mark as favorite'}
                          onClick={() => handleToggleStar(proj)}
                          className="p-1.5 rounded-lg text-[#969188] hover:text-[#D9E86C] cursor-pointer"
                        >
                          <Star size={16} weight={proj.starred ? 'fill' : 'regular'} className={proj.starred ? 'text-[#D9E86C]' : ''} />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#313131] px-1">
                        <span className="caption-5 text-[#969188]">
                          {proj.layers.length} {proj.layers.length === 1 ? 'layer' : 'layers'}
                        </span>

                        {confirmDeleteId === proj.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(proj.id)}
                              className="caption-3 text-[#F27C7C] hover:underline cursor-pointer"
                            >
                              Confirm delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="caption-4 text-[#969188] hover:text-[#F5F0E8] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Duplicate ${proj.title}`}
                              onClick={() => handleDuplicate(proj.id)}
                              className="p-1.5 rounded-lg text-[#969188] hover:text-[#F5F0E8] hover:bg-[#272727] cursor-pointer"
                            >
                              <Copy size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Export JSON for ${proj.title}`}
                              onClick={() => {
                                exportProjectToJSON(proj);
                                onToast('success', `Downloaded ${proj.title} JSON.`);
                              }}
                              className="p-1.5 rounded-lg text-[#969188] hover:text-[#F5F0E8] hover:bg-[#272727] cursor-pointer"
                            >
                              <DownloadSimple size={15} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${proj.title}`}
                              onClick={() => setConfirmDeleteId(proj.id)}
                              className="p-1.5 rounded-lg text-[#969188] hover:text-[#F27C7C] hover:bg-[#272727] cursor-pointer"
                            >
                              <Trash size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'templates' && (
            <div>
              <p className="body-6 text-[#C8C3B9] mb-6">
                Hover any starter composition to preview its timing. Click Use template to open an editable copy.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {TEMPLATE_PROJECTS.map((tpl) => {
                  const previewDoc: ProjectDocument = {
                    ...tpl,
                    ownerId: 'system',
                    createdAt: '',
                    updatedAt: '',
                  };
                  return (
                    <article
                      key={tpl.id}
                      className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-3 flex flex-col gap-3"
                    >
                      <div className="rounded-xl overflow-hidden bg-[#131209] aspect-[4/3]">
                        <CompositionPreview
                          project={previewDoc}
                          autoPlay={false}
                          playOnHover={true}
                          staticTime={1.6}
                        />
                      </div>
                      <div className="px-1">
                        <h2 className="title-3 text-[#F5F0E8]">{tpl.title}</h2>
                        <p className="caption-2 text-[#969188] mt-1">{tpl.description}</p>
                      </div>
                      <div className="mt-auto pt-3 border-t border-[#313131] flex items-center justify-between px-1">
                        <span className="caption-5 text-[#969188] font-mono-num">
                          {tpl.width}x{tpl.height} · {tpl.duration}s
                        </span>
                        <button
                          type="button"
                          disabled={creating}
                          onClick={() => handleUseTemplate(tpl.id)}
                          className="button-xsm px-3 py-1.5 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] cursor-pointer"
                        >
                          Use template
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'presets' && (
            <div>
              <p className="body-6 text-[#C8C3B9] mb-6">
                Built in and custom motion presets. Save any configured layer inside the studio editor to add your own recipes here.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {presets.map((preset) => (
                  <article
                    key={preset.id}
                    className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-3 flex flex-col gap-3"
                  >
                    <div className="rounded-xl overflow-hidden bg-[#131209] aspect-video">
                      <CompositionPreview
                        project={presetPreviewDoc(preset)}
                        autoPlay={true}
                      />
                    </div>
                    <div className="px-1">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="title-4 text-[#F5F0E8]">{preset.name}</h2>
                        {preset.ownerId !== 'system' && (
                          <button
                            type="button"
                            aria-label={`Delete preset ${preset.name}`}
                            onClick={() => handleDeletePreset(preset.id)}
                            className="text-[#969188] hover:text-[#F27C7C] cursor-pointer"
                          >
                            <Trash size={14} />
                          </button>
                        )}
                      </div>
                      <p className="caption-5 text-[#969188] mt-1">{preset.description}</p>
                      <p className="caption-5 text-[#C8C3B9] mt-2 font-mono-num">
                        {preset.category} · {preset.easing} · {preset.enterDuration}s
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form
                onSubmit={handleSaveProfile}
                className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6 flex flex-col gap-4"
              >
                <h2 className="heading-6 text-[#F5F0E8]">Profile</h2>
                <div>
                  <label htmlFor="set-name" className="caption-1 text-[#C8C3B9] block mb-1">
                    Display name
                  </label>
                  <input
                    id="set-name"
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] body-6"
                  />
                </div>
                <div>
                  <span className="caption-1 text-[#C8C3B9] block mb-1">Email address</span>
                  <p className="px-3 py-2 rounded-lg border border-[#313131] bg-[#181818]/60 text-[#969188] body-6">
                    {user?.email}
                  </p>
                </div>
                <button
                  type="submit"
                  className="button-sm self-start px-4 py-2 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] cursor-pointer"
                >
                  Save profile
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6 flex flex-col gap-4"
              >
                <h2 className="heading-6 text-[#F5F0E8]">Password</h2>
                <div>
                  <label htmlFor="set-cur-pw" className="caption-1 text-[#C8C3B9] block mb-1">
                    Current password
                  </label>
                  <input
                    id="set-cur-pw"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] body-6"
                  />
                </div>
                <div>
                  <label htmlFor="set-new-pw" className="caption-1 text-[#C8C3B9] block mb-1">
                    New password
                  </label>
                  <input
                    id="set-new-pw"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] body-6"
                  />
                </div>
                <button
                  type="submit"
                  className="button-sm self-start px-4 py-2 rounded-lg border border-[#3E3E3E] bg-[#272727] text-[#F5F0E8] hover:bg-[#313131] cursor-pointer"
                >
                  Update password
                </button>
              </form>

              <section className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6 flex flex-col gap-4">
                <h2 className="heading-6 text-[#F5F0E8]">Workspace defaults</h2>
                <label className="flex items-center justify-between gap-4 body-6 text-[#C8C3B9]">
                  <span>Enable automatic save inside the editor</span>
                  <input
                    type="checkbox"
                    checked={Boolean(user?.settings?.autoSave)}
                    onChange={(e) =>
                      updateProfile({ settings: { autoSave: e.target.checked } }).then(() =>
                        onToast('success', 'Auto save preference saved.')
                      )
                    }
                    className="accent-[#D9E86C] w-4 h-4 cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between gap-4 body-6 text-[#C8C3B9]">
                  <span>Snap dragged layers to center guides</span>
                  <input
                    type="checkbox"
                    checked={Boolean(user?.settings?.snapToGrid)}
                    onChange={(e) =>
                      updateProfile({ settings: { snapToGrid: e.target.checked } }).then(() =>
                        onToast('success', 'Snap preference saved.')
                      )
                    }
                    className="accent-[#D9E86C] w-4 h-4 cursor-pointer"
                  />
                </label>
                <div className="flex items-center justify-between gap-4">
                  <span className="body-6 text-[#C8C3B9]">Default aspect ratio</span>
                  <select
                    value={user?.settings?.defaultAspect || '16:9'}
                    onChange={(e) =>
                      updateProfile({ settings: { defaultAspect: e.target.value } }).then(() =>
                        onToast('success', 'Default canvas ratio updated.')
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] body-6"
                  >
                    {CANVAS_ASPECT_PRESETS.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </section>

              <section className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6 flex flex-col gap-3">
                <h2 className="heading-6 text-[#F5F0E8]">Local JSON storage</h2>
                <p className="caption-2 text-[#969188]">
                  Records are written atomically to local JSON files with automatic backup copies before every overwrite.
                </p>
                {storageInfo && (
                  <dl className="grid grid-cols-2 gap-3 pt-2 font-mono-num caption-2">
                    <div className="rounded-lg bg-[#181818] border border-[#313131] p-3">
                      <dt className="text-[#969188]">Directory</dt>
                      <dd className="text-[#F5F0E8] mt-1">{storageInfo.dataDirectory}</dd>
                    </div>
                    <div className="rounded-lg bg-[#181818] border border-[#313131] p-3">
                      <dt className="text-[#969188]">Projects stored</dt>
                      <dd className="text-[#F5F0E8] mt-1">{storageInfo.projectsCount}</dd>
                    </div>
                    <div className="rounded-lg bg-[#181818] border border-[#313131] p-3">
                      <dt className="text-[#969188]">Presets stored</dt>
                      <dd className="text-[#F5F0E8] mt-1">{storageInfo.presetsCount}</dd>
                    </div>
                    <div className="rounded-lg bg-[#181818] border border-[#313131] p-3">
                      <dt className="text-[#969188]">Backup copies</dt>
                      <dd className="text-[#D9E86C] mt-1">{storageInfo.backupsCount}</dd>
                    </div>
                  </dl>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
