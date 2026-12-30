import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowCounterClockwise,
  ArrowClockwise,
  ArrowLeft,
  DownloadSimple,
  FloppyDisk,
  FrameCorners,
  GridFour,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  Pause,
  Play,
} from '@phosphor-icons/react';
import { api } from '../lib/api.ts';
import { useAuth } from '../lib/useAuth.tsx';
import {
  evaluateLayer,
  getLayerPropertyValue,
  renderCompositionToCanvas,
} from '../shared/motionEngine.ts';
import { makeLayer } from '../shared/presets.ts';
import { LayerPanel } from '../components/editor/LayerPanel.tsx';
import { InspectorPanel } from '../components/editor/InspectorPanel.tsx';
import { TimelinePanel } from '../components/editor/TimelinePanel.tsx';
import { ExportModal } from '../components/ExportModal.tsx';
import type {
  Keyframe,
  KeyframeProperty,
  MotionPresetItem,
  ProjectDocument,
  TextLayer,
} from '../shared/types.ts';

interface EditorPageProps {
  projectId: string;
  onBack: () => void;
  onToast: (tone: 'info' | 'success' | 'error', text: string) => void;
}

export function EditorPage({ projectId, onBack, onToast }: EditorPageProps) {
  const { user } = useAuth();
  const [project, setProject] = useState<ProjectDocument | null>(null);
  const [presets, setPresets] = useState<MotionPresetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoom, setZoom] = useState(0.75);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving'>('saved');
  const [exportOpen, setExportOpen] = useState(false);

  const [past, setPast] = useState<ProjectDocument[]>([]);
  const [future, setFuture] = useState<ProjectDocument[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const projectRef = useRef<ProjectDocument | null>(null);
  projectRef.current = project;

  // Load project + presets
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([api.getProject(projectId), api.listPresets()])
      .then(([projRes, presetRes]) => {
        if (!active) return;
        setProject(projRes.project);
        setPresets(presetRes.presets);
        setSelectedLayerId(projRes.project.layers[0]?.id || null);
        setCurrentTime(Math.min(1.2, projRes.project.duration * 0.35));
        setSaveState('saved');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Project could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  // Fit canvas zoom gracefully on mount
  useEffect(() => {
    if (!project || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const availW = Math.max(320, rect.width - 64);
    const availH = Math.max(240, rect.height - 64);
    const fit = Math.min(availW / project.width, availH / project.height, 1);
    setZoom(Number(Math.max(0.25, fit).toFixed(2)));
    setPan({ x: 0, y: 0 });
  }, [project?.id, project?.width, project?.height]);

  const persistProject = useCallback(
    async (doc: ProjectDocument) => {
      setSaveState('saving');
      try {
        await api.updateProject(doc.id, doc);
        setSaveState('saved');
      } catch (err) {
        setSaveState('dirty');
        onToast('error', err instanceof Error ? err.message : 'Save failed.');
      }
    },
    [onToast]
  );

  // Push change to history and schedule optional autosave
  const commitChange = useCallback(
    (updater: (prev: ProjectDocument) => ProjectDocument, recordHistory = true) => {
      setProject((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        if (recordHistory) {
          setPast((h) => [...h.slice(-39), prev]);
          setFuture([]);
        }
        setSaveState('dirty');

        if (user?.settings?.autoSave !== false) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          saveTimerRef.current = window.setTimeout(() => {
            persistProject(next);
          }, 1200);
        }
        return next;
      });
    },
    [persistProject, user?.settings?.autoSave]
  );

  const handleManualSave = useCallback(() => {
    if (!projectRef.current) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    persistProject(projectRef.current).then(() => {
      onToast('success', 'Project saved.');
    });
  }, [persistProject, onToast]);

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0 || !projectRef.current) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [projectRef.current!, ...f.slice(0, 39)]);
      setProject(previous);
      setSaveState('dirty');
      return prevPast.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0 || !projectRef.current) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-39), projectRef.current!]);
      setProject(next);
      setSaveState('dirty');
      return prevFuture.slice(1);
    });
  }, []);

  // Playback loop
  useEffect(() => {
    if (!isPlaying || !project) return;
    let rafId = 0;
    let lastTs = performance.now();
    const duration = Math.max(0.5, project.duration);

    const tick = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= duration) {
          if (project.loop) return next % duration;
          setIsPlaying(false);
          return duration;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, project?.duration, project?.loop]);

  // Draw canvas frame whenever state changes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !project) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderCompositionToCanvas(ctx, project, currentTime, {
      showGuides: true,
      selectedLayerId: isPlaying ? null : selectedLayerId,
    });
  }, [project, currentTime, selectedLayerId, isPlaying]);

  // Re-draw when fonts finish loading
  useEffect(() => {
    if (!project || typeof document === 'undefined' || !document.fonts) return;
    document.fonts.ready.then(() => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx && projectRef.current) {
        renderCompositionToCanvas(ctx, projectRef.current, currentTime, {
          showGuides: true,
          selectedLayerId: isPlaying ? null : selectedLayerId,
        });
      }
    });
  }, [project?.layers.length]);

  // Cleanup save timer
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Layer actions
  const handleAddLayer = (kind: 'headline' | 'subtitle' | 'caption' | 'word') => {
    if (!project) return;
    const cx = Math.round(project.width / 2);
    const cy = Math.round(project.height / 2);
    const id = `lyr_${Date.now()}`;
    const baseSize = Math.min(project.width, project.height);
    const layer =
      kind === 'headline'
        ? makeLayer({
            id,
            name: 'Headline',
            text: 'NEW HEADLINE',
            x: cx,
            y: cy - 30,
            width: Math.round(project.width * 0.8),
            fontFamily: 'Syne',
            fontSize: Math.round(baseSize * 0.13),
            fontWeight: 700,
            color: '#F5F0E8',
            preset: 'split-rise',
            startTime: 0,
            endTime: project.duration,
          })
        : kind === 'subtitle'
          ? makeLayer({
              id,
              name: 'Subtitle',
              text: 'Supporting line that frames the main message',
              x: cx,
              y: cy + 80,
              width: Math.round(project.width * 0.65),
              fontFamily: 'Manrope',
              fontSize: Math.max(22, Math.round(baseSize * 0.04)),
              fontWeight: 500,
              color: '#C8C3B9',
              preset: 'slide-up',
              startTime: Math.min(0.4, project.duration * 0.2),
              endTime: project.duration,
            })
          : kind === 'word'
            ? makeLayer({
                id,
                name: 'Accent word',
                text: 'KINETIC',
                x: cx,
                y: cy,
                width: Math.round(project.width * 0.7),
                fontFamily: 'Oswald',
                fontSize: Math.round(baseSize * 0.16),
                fontWeight: 700,
                color: '#171717',
                backgroundColor: '#D9E86C',
                backgroundPadding: 16,
                preset: 'scale-pop',
                startTime: 0,
                endTime: project.duration,
              })
            : makeLayer({
                id,
                name: 'Caption',
                text: 'ISSUE 01 · MOTION STUDY',
                x: cx,
                y: Math.round(project.height * 0.18),
                width: Math.round(project.width * 0.6),
                fontFamily: 'Geist Mono',
                fontSize: Math.max(18, Math.round(baseSize * 0.028)),
                fontWeight: 500,
                letterSpacing: 0.14,
                color: '#F0A0C0',
                preset: 'typewriter',
                enterDuration: 1.0,
                startTime: 0,
                endTime: project.duration,
              });

    commitChange((p) => ({ ...p, layers: [...p.layers, layer] }));
    setSelectedLayerId(id);
  };

  const handleUpdateLayer = useCallback(
    (id: string, patch: Partial<TextLayer>) => {
      commitChange((p) => ({
        ...p,
        layers: p.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
      }));
    },
    [commitChange]
  );

  const handleDeleteLayer = useCallback(
    (id: string) => {
      commitChange((p) => ({
        ...p,
        layers: p.layers.filter((l) => l.id !== id),
      }));
      setSelectedLayerId((cur) => (cur === id ? null : cur));
    },
    [commitChange]
  );

  const handleDuplicateLayer = (id: string) => {
    if (!project) return;
    const src = project.layers.find((l) => l.id === id);
    if (!src) return;
    const copy: TextLayer = {
      ...src,
      id: `lyr_${Date.now()}`,
      name: `${src.name} Copy`,
      x: src.x + 28,
      y: src.y + 28,
    };
    commitChange((p) => ({ ...p, layers: [...p.layers, copy] }));
    setSelectedLayerId(copy.id);
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down') => {
    commitChange((p) => {
      const idx = p.layers.findIndex((l) => l.id === id);
      if (idx === -1) return p;
      const target = dir === 'up' ? idx + 1 : idx - 1;
      if (target < 0 || target >= p.layers.length) return p;
      const next = [...p.layers];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...p, layers: next };
    });
  };

  const handleApplyPreset = (preset: MotionPresetItem) => {
    if (!selectedLayerId) return;
    handleUpdateLayer(selectedLayerId, {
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
    });
    setCurrentTime(0);
    setIsPlaying(true);
    onToast('success', `Applied preset ${preset.name}.`);
  };

  const handleSaveAsPreset = async (name: string) => {
    if (!project || !selectedLayerId) return;
    const layer = project.layers.find((l) => l.id === selectedLayerId);
    if (!layer) return;
    try {
      const { preset } = await api.createPreset({
        name,
        description: `Saved from ${layer.name} in ${project.title}`,
        category: 'kinetic',
        preset: layer.preset,
        enterDuration: layer.enterDuration,
        exitPreset: layer.exitPreset,
        exitDuration: layer.exitDuration,
        easing: layer.easing,
        stagger: layer.stagger,
        waveAmplitude: layer.waveAmplitude,
        waveFrequency: layer.waveFrequency,
        clipReveal: layer.clipReveal,
        keyframes: layer.keyframes,
      });
      setPresets((prev) => [...prev, preset]);
      onToast('success', `Saved preset ${preset.name}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Could not save preset.');
    }
  };

  // Keyframe editing
  const handleAddKeyframeAtPlayhead = (layerId: string, prop: KeyframeProperty) => {
    if (!project) return;
    const layer = project.layers.find((l) => l.id === layerId);
    if (!layer) return;
    const t = Number(currentTime.toFixed(2));
    const currentValue = getLayerPropertyValue(layer, prop);
    const existing = layer.keyframes?.[prop] || [];
    const nearIdx = existing.findIndex((k) => Math.abs(k.time - t) < 0.08);
    let updated: Keyframe[];
    if (nearIdx >= 0) {
      updated = existing.map((k, i) => (i === nearIdx ? { ...k, value: currentValue } : k));
    } else {
      updated = [
        ...existing,
        {
          id: `kf_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          time: t,
          value: currentValue,
          easing: layer.easing || 'easeOutExpo',
        },
      ].sort((a, b) => a.time - b.time);
    }
    handleUpdateLayer(layerId, {
      keyframes: { ...layer.keyframes, [prop]: updated },
    });
    onToast('info', `Keyframe added for ${prop} at ${t.toFixed(2)}s.`);
  };

  const handleUpdateKeyframe = (
    layerId: string,
    prop: KeyframeProperty,
    kfId: string,
    patch: Partial<Keyframe>
  ) => {
    commitChange((p) => ({
      ...p,
      layers: p.layers.map((l) => {
        if (l.id !== layerId) return l;
        const list = (l.keyframes?.[prop] || []).map((k) =>
          k.id === kfId ? { ...k, ...patch } : k
        );
        return { ...l, keyframes: { ...l.keyframes, [prop]: list } };
      }),
    }));
  };

  const handleDeleteKeyframe = (layerId: string, prop: KeyframeProperty, kfId: string) => {
    commitChange((p) => ({
      ...p,
      layers: p.layers.map((l) => {
        if (l.id !== layerId) return l;
        const list = (l.keyframes?.[prop] || []).filter((k) => k.id !== kfId);
        return { ...l, keyframes: { ...l.keyframes, [prop]: list } };
      }),
    }));
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleManualSave();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isTyping) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (isTyping) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((v) => !v);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId && projectRef.current) {
        const layer = projectRef.current.layers.find((l) => l.id === selectedLayerId);
        if (layer && !layer.locked) {
          e.preventDefault();
          handleDeleteLayer(selectedLayerId);
        }
      } else if (selectedLayerId && projectRef.current && e.key.startsWith('Arrow')) {
        const layer = projectRef.current.layers.find((l) => l.id === selectedLayerId);
        if (layer && !layer.locked) {
          e.preventDefault();
          const step = e.shiftKey ? 10 : 2;
          const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
          const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
          handleUpdateLayer(selectedLayerId, { x: layer.x + dx, y: layer.y + dy });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleManualSave, handleUndo, handleRedo, selectedLayerId, handleDeleteLayer, handleUpdateLayer]);

  // Direct drag & hit-testing on composition canvas
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!project || !canvasRef.current) return;
    if (e.altKey || e.button === 1) {
      // Pan viewport
      const startX = e.clientX;
      const startY = e.clientY;
      const origPan = { ...pan };
      const onMove = (mv: PointerEvent) => {
        setPan({ x: origPan.x + (mv.clientX - startX), y: origPan.y + (mv.clientY - startY) });
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      return;
    }

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = project.width / rect.width;
    const scaleY = project.height / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Pick topmost visible layer near click point
    let hitLayer: TextLayer | null = null;
    for (let i = project.layers.length - 1; i >= 0; i--) {
      const layer = project.layers[i];
      const st = evaluateLayer(layer, currentTime);
      if (!st.visible) continue;
      const estW = Math.min(layer.width, Math.max(120, layer.text.length * layer.fontSize * 0.45));
      const estH = Math.max(60, layer.text.split('\n').length * layer.fontSize * layer.lineHeight);
      if (
        Math.abs(clickX - st.x) <= estW * 0.6 &&
        Math.abs(clickY - st.y) <= estH * 0.7
      ) {
        hitLayer = layer;
        break;
      }
    }

    if (!hitLayer) {
      setSelectedLayerId(null);
      return;
    }

    setSelectedLayerId(hitLayer.id);
    if (hitLayer.locked) return;

    const layerId = hitLayer.id;
    const origX = hitLayer.x;
    const origY = hitLayer.y;
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const snapEnabled = user?.settings?.snapToGrid !== false;

    const onMove = (mv: PointerEvent) => {
      let nextX = origX + (mv.clientX - startClientX) * scaleX;
      let nextY = origY + (mv.clientY - startClientY) * scaleY;
      if (snapEnabled) {
        if (Math.abs(nextX - project.width / 2) < 16) nextX = project.width / 2;
        if (Math.abs(nextY - project.height / 2) < 16) nextY = project.height / 2;
      }
      setProject((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === layerId ? { ...l, x: Math.round(nextX), y: Math.round(nextY) } : l
          ),
        };
      });
      setSaveState('dirty');
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (projectRef.current && user?.settings?.autoSave !== false) {
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          if (projectRef.current) persistProject(projectRef.current);
        }, 700);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex items-center justify-center">
        <p className="body-5 text-[#C8C3B9]">Loading TypeMotion studio...</p>
      </div>
    );
  }

  if (loadError || !project) {
    return (
      <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex flex-col items-center justify-center gap-4 px-4">
        <p className="heading-5 text-[#F5F0E8]">{loadError || 'Project not found'}</p>
        <button
          type="button"
          onClick={onBack}
          className="button-sm px-4 py-2 rounded-lg bg-[#D9E86C] text-[#171717] cursor-pointer"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  const selectedLayer = project.layers.find((l) => l.id === selectedLayerId) || null;

  return (
    <div className="h-screen overflow-hidden bg-[#181818] text-[#F5F0E8] flex flex-col">
      {/* Top toolbar */}
      <header className="h-14 shrink-0 border-b border-[#313131] bg-[#1F1F1F] px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to dashboard"
            className="w-9 h-9 rounded-lg border border-[#313131] bg-[#181818] hover:bg-[#272727] text-[#F5F0E8] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <input
            type="text"
            aria-label="Project title"
            value={project.title}
            onChange={(e) => commitChange((p) => ({ ...p, title: e.target.value }))}
            className="title-4 text-[#F5F0E8] bg-transparent border border-transparent hover:border-[#313131] focus:border-[#D9E86C] focus:bg-[#181818] rounded-lg px-2 py-1 min-w-0 w-40 sm:w-56 focus:outline-none truncate"
          />
          <span className="hidden md:inline caption-5 text-[#969188] whitespace-nowrap">
            {saveState === 'saving'
              ? 'Saving...'
              : saveState === 'dirty'
                ? 'Unsaved edits'
                : 'Saved locally'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            disabled={past.length === 0}
            onClick={handleUndo}
            aria-label="Undo"
            className="w-8 h-8 rounded-lg border border-[#313131] bg-[#181818] hover:bg-[#272727] disabled:opacity-35 text-[#F5F0E8] flex items-center justify-center cursor-pointer"
          >
            <ArrowCounterClockwise size={15} />
          </button>
          <button
            type="button"
            disabled={future.length === 0}
            onClick={handleRedo}
            aria-label="Redo"
            className="w-8 h-8 rounded-lg border border-[#313131] bg-[#181818] hover:bg-[#272727] disabled:opacity-35 text-[#F5F0E8] flex items-center justify-center cursor-pointer"
          >
            <ArrowClockwise size={15} />
          </button>

          <button
            type="button"
            onClick={() => commitChange((p) => ({ ...p, gridVisible: !p.gridVisible }))}
            aria-label="Toggle canvas grid"
            className={`hidden sm:flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer ${
              project.gridVisible
                ? 'border-[#D9E86C] bg-[#272727] text-[#D9E86C]'
                : 'border-[#313131] bg-[#181818] text-[#969188]'
            }`}
          >
            <GridFour size={15} />
          </button>
          <button
            type="button"
            onClick={() => commitChange((p) => ({ ...p, safeAreaVisible: !p.safeAreaVisible }))}
            aria-label="Toggle safe area guides"
            className={`hidden sm:flex w-8 h-8 rounded-lg border items-center justify-center cursor-pointer ${
              project.safeAreaVisible
                ? 'border-[#F0A0C0] bg-[#272727] text-[#F0A0C0]'
                : 'border-[#313131] bg-[#181818] text-[#969188]'
            }`}
          >
            <FrameCorners size={15} />
          </button>

          <div className="hidden md:flex items-center gap-1 mx-1 border border-[#313131] rounded-lg bg-[#181818] px-1">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))))}
              className="p-1.5 text-[#C8C3B9] hover:text-[#F5F0E8] cursor-pointer"
            >
              <MagnifyingGlassMinus size={14} />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(0.65);
                setPan({ x: 0, y: 0 });
              }}
              className="font-mono-num caption-5 text-[#F5F0E8] px-1 cursor-pointer"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
              className="p-1.5 text-[#C8C3B9] hover:text-[#F5F0E8] cursor-pointer"
            >
              <MagnifyingGlassPlus size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPlaying((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1.5 button-xsm px-3 py-2 rounded-lg border border-[#313131] bg-[#181818] hover:bg-[#272727] text-[#F5F0E8] cursor-pointer"
          >
            {isPlaying ? <Pause size={13} weight="fill" /> : <Play size={13} weight="fill" />}
            {isPlaying ? 'Pause' : 'Preview'}
          </button>

          <button
            type="button"
            onClick={handleManualSave}
            aria-label="Save project"
            className="w-8 h-8 rounded-lg border border-[#313131] bg-[#181818] hover:bg-[#272727] text-[#F5F0E8] flex items-center justify-center cursor-pointer"
          >
            <FloppyDisk size={15} />
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              setExportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 button-xsm btn-press px-3 py-2 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] cursor-pointer whitespace-nowrap"
          >
            <DownloadSimple size={14} weight="bold" />
            Export
          </button>
        </div>
      </header>

      {/* Main 3-column studio layout */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        <LayerPanel
          layers={project.layers}
          selectedLayerId={selectedLayerId}
          presets={presets}
          onSelectLayer={setSelectedLayerId}
          onAddLayer={handleAddLayer}
          onUpdateLayer={handleUpdateLayer}
          onDeleteLayer={handleDeleteLayer}
          onDuplicateLayer={handleDuplicateLayer}
          onMoveLayer={handleMoveLayer}
          onApplyPreset={handleApplyPreset}
        />

        {/* Central composition stage */}
        <main
          id="main-content"
          ref={stageRef}
          onWheel={(e) => {
            if (e.ctrlKey || e.metaKey) {
              e.preventDefault();
              setZoom((z) =>
                Math.max(0.2, Math.min(2, Number((z - Math.sign(e.deltaY) * 0.08).toFixed(2))))
              );
            }
          }}
          className="flex-1 min-h-[320px] bg-[#131209] relative overflow-hidden flex items-center justify-center p-6"
        >
          <div
            className="rounded-lg border border-[#313131] overflow-hidden shadow-2xl canvas-checker"
            style={{
              width: `${Math.round(project.width * zoom)}px`,
              height: `${Math.round(project.height * zoom)}px`,
              transform: `translate(${pan.x}px, ${pan.y}px)`,
            }}
          >
            <canvas
              ref={canvasRef}
              width={project.width}
              height={project.height}
              onPointerDown={handleCanvasPointerDown}
              aria-label="Composition editing canvas"
              className="w-full h-full block cursor-move touch-none"
            />
          </div>

          <p className="absolute bottom-3 left-4 caption-5 text-[#969188] font-mono-num pointer-events-none">
            {project.width}x{project.height} · {project.fps} fps
          </p>
        </main>

        <InspectorPanel
          project={project}
          selectedLayer={selectedLayer}
          currentTime={currentTime}
          onUpdateProject={(patch) => commitChange((p) => ({ ...p, ...patch }))}
          onUpdateLayer={handleUpdateLayer}
          onAddKeyframeAtPlayhead={handleAddKeyframeAtPlayhead}
          onSaveAsPreset={handleSaveAsPreset}
        />
      </div>

      {/* Bottom timeline editor */}
      <TimelinePanel
        project={project}
        currentTime={currentTime}
        isPlaying={isPlaying}
        selectedLayerId={selectedLayerId}
        onSeek={(t) => {
          setIsPlaying(false);
          setCurrentTime(t);
        }}
        onTogglePlay={() => setIsPlaying((v) => !v)}
        onRestart={() => {
          setCurrentTime(0);
          setIsPlaying(true);
        }}
        onToggleLoop={() => commitChange((p) => ({ ...p, loop: !p.loop }))}
        onSelectLayer={setSelectedLayerId}
        onUpdateLayer={handleUpdateLayer}
        onUpdateKeyframe={handleUpdateKeyframe}
        onDeleteKeyframe={handleDeleteKeyframe}
      />

      {exportOpen && (
        <ExportModal
          project={project}
          currentTime={currentTime}
          onClose={() => setExportOpen(false)}
          onToast={onToast}
        />
      )}
    </div>
  );
}
