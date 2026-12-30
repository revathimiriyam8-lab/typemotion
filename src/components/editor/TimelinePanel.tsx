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
          >
            <Repeat size={15} />
          </button>
          <span className="font-mono-num caption-2 text-[#F5F0E8] ml-2">
            {formatTimecode(currentTime)}{' '}
            <span className="text-[#969188]">/ {formatTimecode(duration)}</span>
          </span>
        </div>

        {/* Selected keyframe editor inline */}
        {activeKfData ? (
          <div className="flex items-center gap-2 caption-4">
            <Diamond size={12} weight="fill" className="text-[#F0A0C0]" />
            <span className="text-[#F5F0E8] font-mono-num">{activeKfData.prop}</span>
            <input
              type="number"
              step={0.05}
              value={activeKfData.kf.value}
              aria-label="Keyframe value"
              onChange={(e) =>
                onUpdateKeyframe(activeKfData.layer.id, activeKfData.prop, activeKfData.kf.id, {
                  value: Number(e.target.value),
                })
              }
              className="w-20 px-2 py-1 rounded border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] font-mono-num"
            />
            <select
              value={activeKfData.kf.easing}
              aria-label="Keyframe easing"
              onChange={(e) =>
                onUpdateKeyframe(activeKfData.layer.id, activeKfData.prop, activeKfData.kf.id, {
                  easing: e.target.value as EasingType,
                })
              }
              className="px-2 py-1 rounded border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8]"
            >
              <option value="easeOutExpo">Expo out</option>
              <option value="easeOutCubic">Cubic out</option>
              <option value="easeInOutCubic">Cubic in out</option>
              <option value="easeOutBack">Back</option>
              <option value="spring">Spring</option>
              <option value="linear">Linear</option>
            </select>
            <button
              type="button"
              aria-label="Delete selected keyframe"
              onClick={() => {
                onDeleteKeyframe(activeKfData.layer.id, activeKfData.prop, activeKfData.kf.id);
                setSelectedKf(null);
              }}
              className="p-1 text-[#969188] hover:text-[#F27C7C] cursor-pointer"
            >
              <Trash size={14} />
            </button>
          </div>
        ) : (
          <span className="caption-5 text-[#969188] hidden sm:inline">
            Space to play · Drag clip edges to trim · Click diamond markers to edit curves
          </span>
        )}
      </div>

      {/* Tracks grid */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Track labels */}
        <div className="w-[180px] shrink-0 border-r border-[#313131] bg-[#1F1F1F] overflow-y-auto studio-scroll">
          <div className="h-7 border-b border-[#313131] px-3 flex items-center caption-5 text-[#969188]">
            Track layers
          </div>
          {project.layers.map((layer) => {
            const hasKfs = Object.values(layer.keyframes || {}).some(
              (arr) => arr && arr.length > 0
            );
            const isExpanded = Boolean(expandedLayerIds[layer.id]);
            return (
              <div key={layer.id}>
                <button
                  type="button"
                  onClick={() => onSelectLayer(layer.id)}
                  className={`w-full h-9 px-2 flex items-center gap-1.5 border-b border-[#313131] text-left cursor-pointer ${
                    layer.id === selectedLayerId ? 'bg-[#272727] text-[#D9E86C]' : 'text-[#C8C3B9]'
                  }`}
                >
                  {hasKfs ? (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpandedLayerIds((prev) => ({
                          ...prev,
                          [layer.id]: !prev[layer.id],
                        }));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.stopPropagation();
                          setExpandedLayerIds((prev) => ({
                            ...prev,
                            [layer.id]: !prev[layer.id],
                          }));
                        }
                      }}
                      className="p-0.5 text-[#969188] hover:text-[#F5F0E8]"
                    >
                      {isExpanded ? <CaretDown size={12} /> : <CaretRight size={12} />}
                    </span>
                  ) : (
                    <span className="w-4" />
                  )}
                  <span className="caption-4 truncate flex-1">{layer.name}</span>
                </button>

                {isExpanded &&
                  KEYFRAME_PROPERTIES.map((prop) => {
                    const list = layer.keyframes?.[prop.key];
                    if (!list || list.length === 0) return null;
                    return (
                      <div
                        key={prop.key}
                        className="h-7 px-7 flex items-center border-b border-[#313131] bg-[#181818] caption-5 text-[#969188]"
                      >
                        {prop.label}
                      </div>
                    );
                  })}
              </div>
            );
          })}
        </div>

        {/* Ruler and clip bars */}
        <div className="flex-1 overflow-y-auto studio-scroll relative bg-[#181818]">
          <div ref={trackAreaRef} className="relative min-h-full select-none">
            {/* Scrubber ruler */}
            <div
              onPointerDown={handleRulerPointerDown}
              onPointerMove={handleRulerPointerMove}
              className="sticky top-0 z-20 h-7 border-b border-[#313131] bg-[#1F1F1F] cursor-ew-resize relative"
            >
              {Array.from({ length: tickCount + 1 }).map((_, idx) => {
                const frac = idx / tickCount;
                const sec = frac * duration;
                return (
                  <div
                    key={idx}
                    className="absolute top-0 bottom-0 flex flex-col justify-between"
                    style={{ left: `${frac * 100}%` }}
                  >
                    <span className="font-mono-num text-[10px] text-[#969188] pl-1 pt-0.5 whitespace-nowrap">
                      {sec.toFixed(1)}s
                    </span>
                    <span className="w-px h-2 bg-[#575757]" />
                  </div>
                );
              })}
            </div>

            {/* Layer clips */}
            {project.layers.map((layer) => {
              const startPct = (layer.startTime / duration) * 100;
              const widthPct = Math.max(2, ((layer.endTime - layer.startTime) / duration) * 100);
              const isSelected = layer.id === selectedLayerId;
              const isExpanded = Boolean(expandedLayerIds[layer.id]);

              return (
                <div key={layer.id}>
                  <div className="h-9 border-b border-[#313131] relative">
                    <div
                      onPointerDown={(e) => {
                        onSelectLayer(layer.id);
                        startBarDrag(e, layer, 'move');
                      }}
                      className={`absolute top-1.5 bottom-1.5 rounded-md border flex items-center justify-between px-2 cursor-grab active:cursor-grabbing ${
                        isSelected
                          ? 'bg-[#D9E86C]/25 border-[#D9E86C] text-[#F5F0E8]'
                          : 'bg-[#7771E8]/25 border-[#7771E8] text-[#F5F0E8]'
                      }`}
                      style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                    >
                      <div
                        onPointerDown={(e) => startBarDrag(e, layer, 'start')}
                        className="absolute left-0 top-0 bottom-0 w-2 cursor-col-resize"
                      />
                      <span className="caption-5 truncate px-1">{layer.preset}</span>
                      <div
                        onPointerDown={(e) => startBarDrag(e, layer, 'end')}
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize"
                      />
                    </div>
                  </div>

                  {isExpanded &&
                    KEYFRAME_PROPERTIES.map((prop) => {
                      const list = layer.keyframes?.[prop.key];
                      if (!list || list.length === 0) return null;
                      return (
                        <div
                          key={prop.key}
                          className="h-7 border-b border-[#313131] relative bg-[#131209]"
                        >
                          {list.map((kf) => {
                            const leftPct = Math.max(0, Math.min(100, (kf.time / duration) * 100));
                            const isKfSel =
                              selectedKf?.layerId === layer.id &&
                              selectedKf.prop === prop.key &&
                              selectedKf.kfId === kf.id;
                            return (
                              <button
                                key={kf.id}
                                type="button"
                                aria-label={`${prop.label} keyframe at ${kf.time.toFixed(2)}s`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedKf({ layerId: layer.id, prop: prop.key, kfId: kf.id });
                                  onSeek(kf.time);
                                }}
                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer"
                                style={{ left: `${leftPct}%` }}
                              >
                                <Diamond
                                  size={12}
                                  weight="fill"
                                  className={isKfSel ? 'text-[#D9E86C]' : 'text-[#F0A0C0]'}
                                />
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              );
            })}

            {/* Playhead vertical cursor */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-[2px] bg-[#D9E86C] z-30"
              style={{ left: `${(currentTime / duration) * 100}%` }}
            >
              <div className="w-2.5 h-2.5 -ml-[4px] bg-[#D9E86C] rotate-45 -mt-1" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
