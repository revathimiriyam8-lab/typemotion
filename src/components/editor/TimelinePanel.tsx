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

  const startBarDrag = (
    e: React.PointerEvent,
    layer: TextLayer,
    mode: 'move' | 'start' | 'end'
  ) => {
    e.stopPropagation();
    const el = trackAreaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const startX = e.clientX;
    const origStart = layer.startTime;
    const origEnd = layer.endTime;
    const span = origEnd - origStart;

    const onMove = (mv: PointerEvent) => {
      const dt = ((mv.clientX - startX) / Math.max(1, rect.width)) * duration;
      if (mode === 'move') {
        const nextStart = Math.max(0, Math.min(duration - span, origStart + dt));
        onUpdateLayer(layer.id, {
          startTime: Number(nextStart.toFixed(2)),
          endTime: Number((nextStart + span).toFixed(2)),
        });
      } else if (mode === 'start') {
        const nextStart = Math.max(0, Math.min(origEnd - 0.15, origStart + dt));
        onUpdateLayer(layer.id, { startTime: Number(nextStart.toFixed(2)) });
      } else {
        const nextEnd = Math.max(origStart + 0.15, Math.min(duration, origEnd + dt));
        onUpdateLayer(layer.id, { endTime: Number(nextEnd.toFixed(2)) });
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const tickCount = Math.min(12, Math.max(4, Math.ceil(duration)));
  const activeKfData = (() => {
    if (!selectedKf) return null;
    const layer = project.layers.find((l) => l.id === selectedKf.layerId);
    const kf = layer?.keyframes?.[selectedKf.prop]?.find((k) => k.id === selectedKf.kfId);
    if (!layer || !kf) return null;
    return { layer, prop: selectedKf.prop, kf };
  })();

  return (
    <section
      aria-label="Animation timeline"
      className="h-[228px] shrink-0 border-t border-[#313131] bg-[#1F1F1F] flex flex-col"
    >
      {/* Transport bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 border-b border-[#313131] bg-[#181818]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart playback"
            className="w-8 h-8 rounded-lg border border-[#313131] bg-[#1F1F1F] hover:bg-[#272727] text-[#F5F0E8] flex items-center justify-center cursor-pointer"
          >
            <SkipBack size={15} weight="fill" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            className="w-9 h-8 rounded-lg bg-[#D9E86C] hover:bg-[#C8D856] text-[#171717] flex items-center justify-center cursor-pointer"
          >
            {isPlaying ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
          </button>
          <button
            type="button"
            onClick={onToggleLoop}
            aria-label="Toggle loop playback"
            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
              project.loop
                ? 'border-[#D9E86C] bg-[#272727] text-[#D9E86C]'
                : 'border-[#313131] bg-[#1F1F1F] text-[#969188]'
            }`}
