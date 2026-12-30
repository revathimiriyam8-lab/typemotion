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
                                setEditingId(null);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="w-full px-1.5 py-0.5 rounded bg-[#181818] border border-[#D9E86C] text-[#F5F0E8] caption-3 focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingId(layer.id);
                              setDraftName(layer.name);
                            }}
                            className="text-left w-full truncate caption-3 text-[#F5F0E8] cursor-pointer"
                            title="Double click to rename"
                          >
                            {layer.name}
                          </button>
                        )}
                        <p className="caption-5 text-[#969188] truncate mt-0.5 font-mono-num">
                          {layer.preset} · {layer.startTime.toFixed(1)}s to {layer.endTime.toFixed(1)}s
                        </p>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateLayer(layer.id, { visible: !layer.visible });
                          }}
                          className="p-1 rounded text-[#969188] hover:text-[#F5F0E8] cursor-pointer"
                        >
                          {layer.visible ? <Eye size={13} /> : <EyeSlash size={13} />}
                        </button>
                        <button
                          type="button"
                          aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateLayer(layer.id, { locked: !layer.locked });
                          }}
                          className="p-1 rounded text-[#969188] hover:text-[#F5F0E8] cursor-pointer"
                        >
                          {layer.locked ? (
                            <Lock size={13} className="text-[#F0A0C0]" />
                          ) : (
                            <LockOpen size={13} />
                          )}
                        </button>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="flex items-center justify-between mt-2 pt-2 border-t border-[#313131]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isTop}
                            aria-label="Bring layer forward"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveLayer(layer.id, 'up');
                            }}
                            className="p-1 rounded text-[#C8C3B9] hover:bg-[#313131] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={isBottom}
                            aria-label="Send layer backward"
                            onClick={(e) => {
                              e.stopPropagation();
                              onMoveLayer(layer.id, 'down');
                            }}
                            className="p-1 rounded text-[#C8C3B9] hover:bg-[#313131] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown size={13} />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Duplicate layer"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDuplicateLayer(layer.id);
                            }}
                            className="p-1 rounded text-[#C8C3B9] hover:bg-[#313131] cursor-pointer"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete layer"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteLayer(layer.id);
                            }}
                            className="p-1 rounded text-[#969188] hover:text-[#F27C7C] hover:bg-[#313131] cursor-pointer"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2">
          <p className="caption-5 text-[#969188] mb-2">
            {selectedLayerId
              ? 'Click any preset to apply it to the active layer.'
              : 'Select a text layer first to apply a motion preset.'}
          </p>
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={!selectedLayerId}
              onClick={() => onApplyPreset(preset)}
              className="w-full text-left rounded-xl border border-[#313131] bg-[#181818] hover:border-[#D9E86C] disabled:opacity-45 p-3 motion-color cursor-pointer"
            >
              <p className="caption-3 text-[#F5F0E8]">{preset.name}</p>
              <p className="caption-5 text-[#969188] mt-1">{preset.description}</p>
              <p className="caption-5 text-[#D9E86C] font-mono-num mt-2">
                {preset.preset} · {preset.easing} · {preset.enterDuration}s
              </p>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
