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
        </button>
      </div>

      {tab === 'layers' ? (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Quick add text elements */}
          <div className="p-3 border-b border-[#313131]">
            <p className="caption-5 text-[#969188] mb-2">Add text element</p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'headline', label: 'Headline' },
                  { id: 'subtitle', label: 'Subtitle' },
                  { id: 'word', label: 'Accent word' },
                  { id: 'caption', label: 'Caption' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onAddLayer(item.id)}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] hover:border-[#D9E86C] text-[#F5F0E8] caption-4 motion-color cursor-pointer"
                >
                  <Plus size={12} className="text-[#D9E86C] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Layer stack */}
          <div className="flex-1 overflow-y-auto studio-scroll p-2 space-y-1">
            {displayLayers.length === 0 ? (
              <p className="caption-5 text-[#969188] text-center py-8 px-3">
                No text layers yet. Add a headline above to begin.
              </p>
            ) : (
              displayLayers.map((layer, dispIdx) => {
                const isSelected = layer.id === selectedLayerId;
                const isTop = dispIdx === 0;
                const isBottom = dispIdx === displayLayers.length - 1;

                return (
                  <div
                    key={layer.id}
                    onClick={() => onSelectLayer(layer.id)}
                    className={`group rounded-xl border p-2.5 motion-color cursor-pointer ${
                      isSelected
                        ? 'border-[#D9E86C] bg-[#272727]'
                        : 'border-[#313131] bg-[#181818] hover:border-[#575757]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        {editingId === layer.id ? (
                          <input
                            autoFocus
                            value={draftName}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={() => {
                              if (draftName.trim()) {
                                onUpdateLayer(layer.id, { name: draftName.trim() });
                              }
                              setEditingId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                if (draftName.trim()) {
                                  onUpdateLayer(layer.id, { name: draftName.trim() });
                                }
