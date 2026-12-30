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
