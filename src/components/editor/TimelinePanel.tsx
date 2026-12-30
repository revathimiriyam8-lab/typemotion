import { useRef, useState } from 'react';
import {
  CaretDown,
  CaretRight,
  Diamond,
  Pause,
  Play,
  Repeat,
  SkipBack,
  Trash,
} from '@phosphor-icons/react';
import { formatTimecode } from '../../shared/motionEngine.ts';
import {
  KEYFRAME_PROPERTIES,
  type EasingType,
  type Keyframe,
  type KeyframeProperty,
  type ProjectDocument,
  type TextLayer,
} from '../../shared/types.ts';

interface TimelinePanelProps {
  project: ProjectDocument;
  currentTime: number;
  isPlaying: boolean;
  selectedLayerId: string | null;
  onSeek: (time: number) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
  onToggleLoop: () => void;
  onSelectLayer: (id: string) => void;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onUpdateKeyframe: (
    layerId: string,
    prop: KeyframeProperty,
    kfId: string,
    patch: Partial<Keyframe>
  ) => void;
  onDeleteKeyframe: (layerId: string, prop: KeyframeProperty, kfId: string) => void;
}

export function TimelinePanel({
  project,
  currentTime,
  isPlaying,
  selectedLayerId,
  onSeek,
  onTogglePlay,
  onRestart,
  onToggleLoop,
  onSelectLayer,
  onUpdateLayer,
  onUpdateKeyframe,
  onDeleteKeyframe,
}: TimelinePanelProps) {
  const trackAreaRef = useRef<HTMLDivElement | null>(null);
  const [expandedLayerIds, setExpandedLayerIds] = useState<Record<string, boolean>>({});
  const [selectedKf, setSelectedKf] = useState<{
    layerId: string;
    prop: KeyframeProperty;
    kfId: string;
  } | null>(null);

  const duration = Math.max(0.5, project.duration);

  const scrubFromClientX = (clientX: number) => {
    const el = trackAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onSeek(frac * duration);
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    scrubFromClientX(e.clientX);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    scrubFromClientX(e.clientX);
  };
