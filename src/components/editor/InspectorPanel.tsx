import { useState } from 'react';
import {
  BookmarkSimple,
  Diamond,
  TextAlignCenter,
  TextAlignLeft,
  TextAlignRight,
} from '@phosphor-icons/react';
import {
  CANVAS_ASPECT_PRESETS,
  KEYFRAME_PROPERTIES,
  STUDIO_FONTS,
  type AnimationPreset,
  type BlendModeType,
  type ClipRevealMode,
  type EasingType,
  type ExitPreset,
  type KeyframeProperty,
  type ProjectDocument,
  type TextLayer,
  type TextTransformMode,
} from '../../shared/types.ts';

interface InspectorPanelProps {
  project: ProjectDocument;
  selectedLayer: TextLayer | null;
  currentTime: number;
  onUpdateProject: (patch: Partial<ProjectDocument>) => void;
  onUpdateLayer: (id: string, patch: Partial<TextLayer>) => void;
  onAddKeyframeAtPlayhead: (layerId: string, prop: KeyframeProperty) => void;
  onSaveAsPreset: (name: string) => Promise<void>;
}

const ANIMATION_PRESETS: { id: AnimationPreset; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade' },
  { id: 'slide-up', label: 'Slide up' },
  { id: 'slide-down', label: 'Slide down' },
  { id: 'slide-left', label: 'Slide left' },
  { id: 'slide-right', label: 'Slide right' },
  { id: 'scale-pop', label: 'Scale pop' },
  { id: 'rotate-in', label: 'Rotate in' },
  { id: 'reveal-wipe', label: 'Reveal wipe' },
  { id: 'bounce', label: 'Bounce' },
  { id: 'wave', label: 'Wave loop' },
  { id: 'typewriter', label: 'Typewriter' },
  { id: 'blur-in', label: 'Blur focus' },
  { id: 'split-rise', label: 'Split rise' },
  { id: 'custom', label: 'Keyframes only' },
];

const EXIT_PRESETS: { id: ExitPreset; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'fade', label: 'Fade out' },
  { id: 'slide-up', label: 'Slide up' },
  { id: 'slide-down', label: 'Slide down' },
  { id: 'scale-out', label: 'Scale out' },
  { id: 'blur-out', label: 'Blur out' },
];

const EASINGS: { id: EasingType; label: string }[] = [
  { id: 'easeOutExpo', label: 'Exponential out' },
  { id: 'easeOutCubic', label: 'Cubic out' },
  { id: 'easeInOutCubic', label: 'Cubic in out' },
  { id: 'easeOutQuart', label: 'Quart out' },
  { id: 'easeOutBack', label: 'Overshoot back' },
  { id: 'easeOutBounce', label: 'Bounce out' },
  { id: 'spring', label: 'Spring settle' },
  { id: 'linear', label: 'Linear' },
];

const SWATCHES = ['#171717', '#F5F0E8', '#F0A0C0', '#D9E86C', '#7771E8', '#000000'];

export function InspectorPanel({
  project,
  selectedLayer,
  currentTime,
  onUpdateProject,
  onUpdateLayer,
  onAddKeyframeAtPlayhead,
  onSaveAsPreset,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<'type' | 'motion' | 'effects'>('type');
  const [presetName, setPresetName] = useState('');
  const [savingPreset, setSavingPreset] = useState(false);

  if (!selectedLayer) {
    return (
      <aside className="w-full lg:w-[292px] shrink-0 border-l border-[#313131] bg-[#1F1F1F] p-4 overflow-y-auto studio-scroll space-y-5">
        <div>
          <h2 className="title-4 text-[#F5F0E8]">Composition</h2>
          <p className="caption-5 text-[#969188] mt-0.5">
            Select a text layer on canvas to edit typography and animation.
          </p>
        </div>

        <div className="space-y-3 pt-3 border-t border-[#313131]">
          <p className="caption-3 text-[#C8C3B9]">Aspect ratio preset</p>
          <div className="grid grid-cols-1 gap-1.5">
            {CANVAS_ASPECT_PRESETS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateProject({ width: a.width, height: a.height })}
                className={`flex items-center justify-between px-3 py-2 rounded-lg border caption-4 motion-color cursor-pointer ${
                  project.width === a.width && project.height === a.height
                    ? 'border-[#D9E86C] bg-[#272727] text-[#D9E86C]'
                    : 'border-[#313131] bg-[#181818] text-[#C8C3B9] hover:text-[#F5F0E8]'
                }`}
              >
                <span>{a.label}</span>
                <span className="font-mono-num text-[#969188]">
                  {a.width}x{a.height}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="caption-5 text-[#969188] block mb-1">Width (px)</span>
            <input
              type="number"
              min={200}
              max={3840}
              value={project.width}
              onChange={(e) => onUpdateProject({ width: Math.max(200, Number(e.target.value) || 200) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[#969188] block mb-1">Height (px)</span>
            <input
              type="number"
              min={200}
              max={3840}
              value={project.height}
              onChange={(e) => onUpdateProject({ height: Math.max(200, Number(e.target.value) || 200) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[#969188] block mb-1">Duration (s)</span>
            <input
              type="number"
              min={0.5}
              max={60}
              step={0.5}
              value={project.duration}
              onChange={(e) =>
                onUpdateProject({ duration: Math.max(0.5, Math.min(60, Number(e.target.value) || 1)) })
              }
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
            />
          </label>
          <label className="block">
            <span className="caption-5 text-[#969188] block mb-1">FPS</span>
            <input
              type="number"
              min={12}
              max={60}
              value={project.fps}
              onChange={(e) => onUpdateProject({ fps: Math.max(12, Math.min(60, Number(e.target.value) || 30)) })}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
            />
          </label>
        </div>

        <div className="space-y-2 pt-3 border-t border-[#313131]">
          <span className="caption-3 text-[#C8C3B9] block">Canvas background</span>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={project.backgroundColor}
              onChange={(e) => onUpdateProject({ backgroundColor: e.target.value })}
              aria-label="Canvas background color"
              className="w-9 h-9 rounded-lg border border-[#313131] bg-transparent cursor-pointer"
            />
            <div className="flex items-center gap-1.5 flex-wrap">
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Set background to ${hex}`}
                  onClick={() => onUpdateProject({ backgroundColor: hex })}
                  className="w-6 h-6 rounded-md border border-[#575757] cursor-pointer"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between caption-2 text-[#C8C3B9] pt-2">
          <span>Loop timeline playback</span>
          <input
            type="checkbox"
            checked={project.loop}
            onChange={(e) => onUpdateProject({ loop: e.target.checked })}
            className="accent-[#D9E86C] w-4 h-4"
          />
        </label>
      </aside>
    );
  }

  const update = (patch: Partial<TextLayer>) => onUpdateLayer(selectedLayer.id, patch);

  const handleSavePreset = async () => {
    const clean = presetName.trim();
    if (!clean) return;
    setSavingPreset(true);
    try {
      await onSaveAsPreset(clean);
      setPresetName('');
    } finally {
      setSavingPreset(false);
    }
  };

  return (
    <aside className="w-full lg:w-[292px] shrink-0 border-l border-[#313131] bg-[#1F1F1F] flex flex-col min-h-0">
      <div className="grid grid-cols-3 p-2 gap-1 border-b border-[#313131]">
        {(
          [
            { id: 'type', label: 'Type' },
            { id: 'motion', label: 'Motion' },
            { id: 'effects', label: 'Effects' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`button-xsm py-1.5 rounded-lg motion-color cursor-pointer ${
              tab === item.id ? 'bg-[#272727] text-[#D9E86C]' : 'text-[#969188] hover:text-[#F5F0E8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
