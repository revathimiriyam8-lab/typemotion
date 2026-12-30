import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeSlash,
  Lock,
  LockOpen,
  Plus,
  SlidersHorizontal,
  Trash,
  TextT,
} from '@phosphor-icons/react';
import type { MotionPresetItem, TextLayer } from '../../shared/types.ts';

interface LayerPanelProps {
  layers: TextLayer[];
  selectedLayerId: string | null;
  presets: MotionPresetItem[];
  onSelectLayer: (id: string | null) => void;
  onAddLayer: (kind: 'headline' | 'subtitle' | 'caption' | 'word') => void;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onApplyPreset: (preset: MotionPresetItem) => void;
}

export function LayerPanel({
  layers,
  selectedLayerId,
  presets,
  onSelectLayer,
  onAddLayer,
  onUpdateLayer,
  onDeleteLayer,
  onDuplicateLayer,
  onMoveLayer,
  onApplyPreset,
}: LayerPanelProps) {
  const [tab, setTab] = useState<'layers' | 'presets'>('layers');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  // Show top-most layers first in the stack UI
  const displayLayers = [...layers].reverse();

  return (
    <aside className="w-full lg:w-[264px] shrink-0 border-r border-[#313131] bg-[#1F1F1F] flex flex-col min-h-0">
      {/* Mode switcher */}
      <div className="grid grid-cols-2 p-2 gap-1 border-b border-[#313131]">
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`button-xsm py-1.5 rounded-lg flex items-center justify-center gap-1.5 motion-color cursor-pointer ${
            tab === 'layers' ? 'bg-[#272727] text-[#D9E86C]' : 'text-[#969188] hover:text-[#F5F0E8]'
          }`}
        >
          <TextT size={14} />
          Layers ({layers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('presets')}
          className={`button-xsm py-1.5 rounded-lg flex items-center justify-center gap-1.5 motion-color cursor-pointer ${
            tab === 'presets' ? 'bg-[#272727] text-[#D9E86C]' : 'text-[#969188] hover:text-[#F5F0E8]'
          }`}
        >
          <SlidersHorizontal size={14} />
          Presets
