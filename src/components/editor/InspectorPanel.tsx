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

      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {tab === 'type' && (
          <>
            <div>
              <label htmlFor="insp-text" className="caption-5 text-[#969188] block mb-1">
                Text content
              </label>
              <textarea
                id="insp-text"
                rows={3}
                value={selectedLayer.text}
                onChange={(e) => update({ text: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] body-6 focus:border-[#D9E86C] focus:outline-none resize-y"
              />
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Font studio</p>
              <select
                value={selectedLayer.fontFamily}
                onChange={(e) => update({ fontFamily: e.target.value })}
                aria-label="Font family"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                {STUDIO_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Size (px)</span>
                  <input
                    type="number"
                    min={10}
                    max={480}
                    value={selectedLayer.fontSize}
                    onChange={(e) => update({ fontSize: Math.max(10, Number(e.target.value) || 24) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Weight</span>
                  <select
                    value={selectedLayer.fontWeight}
                    onChange={(e) => update({ fontWeight: Number(e.target.value) })}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
                  >
                    <option value={400}>Regular 400</option>
                    <option value={500}>Medium 500</option>
                    <option value={600}>Semibold 600</option>
                    <option value={700}>Bold 700</option>
                  </select>
                </label>
              </div>

              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Line height</span>
                  <span className="font-mono-num">{selectedLayer.lineHeight.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0.7}
                  max={2.2}
                  step={0.05}
                  value={selectedLayer.lineHeight}
                  onChange={(e) => update({ lineHeight: Number(e.target.value) })}
                />
              </div>

              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Letter spacing</span>
                  <span className="font-mono-num">{selectedLayer.letterSpacing.toFixed(2)}em</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={-0.12}
                  max={0.4}
                  step={0.01}
                  value={selectedLayer.letterSpacing}
                  onChange={(e) => update({ letterSpacing: Number(e.target.value) })}
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-[#181818] border border-[#313131] rounded-lg p-1">
                  {(
                    [
                      { id: 'left', icon: <TextAlignLeft size={14} /> },
                      { id: 'center', icon: <TextAlignCenter size={14} /> },
                      { id: 'right', icon: <TextAlignRight size={14} /> },
                    ] as const
                  ).map((al) => (
                    <button
                      key={al.id}
                      type="button"
                      aria-label={`Align ${al.id}`}
                      onClick={() => update({ textAlign: al.id })}
                      className={`p-1.5 rounded cursor-pointer ${
                        selectedLayer.textAlign === al.id
                          ? 'bg-[#272727] text-[#D9E86C]'
                          : 'text-[#969188] hover:text-[#F5F0E8]'
                      }`}
                    >
                      {al.icon}
                    </button>
                  ))}
                </div>

                <select
                  value={selectedLayer.textTransform}
                  aria-label="Text transform"
                  onChange={(e) => update({ textTransform: e.target.value as TextTransformMode })}
                  className="flex-1 px-2 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-4"
                >
                  <option value="none">Normal case</option>
                  <option value="uppercase">Uppercase</option>
                  <option value="lowercase">Lowercase</option>
                  <option value="capitalize">Title case</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Fill and plate</p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedLayer.color === 'transparent' ? '#F5F0E8' : selectedLayer.color}
                  onChange={(e) => update({ color: e.target.value })}
                  aria-label="Text fill color"
                  className="w-8 h-8 rounded border border-[#313131] bg-transparent cursor-pointer"
                />
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => update({ color: hex })}
                    aria-label={`Text color ${hex}`}
                    className="w-5 h-5 rounded border border-[#575757] cursor-pointer"
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => update({ color: selectedLayer.color === 'transparent' ? '#F5F0E8' : 'transparent' })}
                  className="caption-5 text-[#969188] hover:text-[#F5F0E8] ml-auto cursor-pointer"
                >
                  {selectedLayer.color === 'transparent' ? 'Fill' : 'None'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="caption-5 text-[#969188]">Highlight strip</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      selectedLayer.backgroundColor === 'transparent'
                        ? '#D9E86C'
                        : selectedLayer.backgroundColor
                    }
                    onChange={(e) => update({ backgroundColor: e.target.value })}
                    aria-label="Highlight strip color"
                    className="w-7 h-7 rounded border border-[#313131] bg-transparent cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        backgroundColor:
                          selectedLayer.backgroundColor === 'transparent' ? '#D9E86C' : 'transparent',
                      })
                    }
                    className="caption-4 text-[#C8C3B9] hover:text-[#F5F0E8] cursor-pointer"
                  >
                    {selectedLayer.backgroundColor === 'transparent' ? 'Add' : 'Remove'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Position and transform</p>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">X</span>
                  <input
                    type="number"
                    value={Math.round(selectedLayer.x)}
                    onChange={(e) => update({ x: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Y</span>
                  <input
                    type="number"
                    value={Math.round(selectedLayer.y)}
                    onChange={(e) => update({ y: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Box width</span>
                  <input
                    type="number"
                    min={80}
                    max={3000}
                    value={Math.round(selectedLayer.width)}
                    onChange={(e) => update({ width: Math.max(80, Number(e.target.value) || 400) })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Rotation</span>
                  <input
                    type="number"
                    min={-360}
                    max={360}
                    value={Math.round(selectedLayer.rotation)}
                    onChange={(e) => update({ rotation: Number(e.target.value) || 0 })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
              </div>
              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Opacity</span>
                  <span className="font-mono-num">{Math.round(selectedLayer.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0}
                  max={1}
                  step={0.01}
                  value={selectedLayer.opacity}
                  onChange={(e) => update({ opacity: Number(e.target.value) })}
                />
              </div>
            </div>
          </>
        )}

        {tab === 'motion' && (
          <>
            <div className="space-y-3">
              <p className="caption-3 text-[#C8C3B9]">Entrance animation</p>
              <select
                value={selectedLayer.preset}
                onChange={(e) => update({ preset: e.target.value as AnimationPreset })}
                aria-label="Entrance preset"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                {ANIMATION_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedLayer.easing}
                onChange={(e) => update({ easing: e.target.value as EasingType })}
                aria-label="Easing curve"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                {EASINGS.map((ease) => (
                  <option key={ease.id} value={ease.id}>
                    {ease.label}
                  </option>
                ))}
              </select>

              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Entrance duration</span>
                  <span className="font-mono-num">{selectedLayer.enterDuration.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0.1}
                  max={4}
                  step={0.05}
                  value={selectedLayer.enterDuration}
                  onChange={(e) => update({ enterDuration: Number(e.target.value) })}
                />
              </div>

              {selectedLayer.preset === 'split-rise' && (
                <div>
                  <div className="flex justify-between caption-5 text-[#969188] mb-1">
                    <span>Character stagger</span>
                    <span className="font-mono-num">{selectedLayer.stagger.toFixed(3)}s</span>
                  </div>
                  <input
                    type="range"
                    className="studio-range w-full"
                    min={0.01}
                    max={0.16}
                    step={0.005}
                    value={selectedLayer.stagger}
                    onChange={(e) => update({ stagger: Number(e.target.value) })}
                  />
                </div>
              )}

              {selectedLayer.preset === 'wave' && (
                <>
                  <div>
                    <div className="flex justify-between caption-5 text-[#969188] mb-1">
                      <span>Wave amplitude</span>
                      <span className="font-mono-num">{selectedLayer.waveAmplitude}px</span>
                    </div>
                    <input
                      type="range"
                      className="studio-range w-full"
                      min={2}
                      max={64}
                      step={1}
                      value={selectedLayer.waveAmplitude}
                      onChange={(e) => update({ waveAmplitude: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <div className="flex justify-between caption-5 text-[#969188] mb-1">
                      <span>Wave frequency</span>
                      <span className="font-mono-num">{selectedLayer.waveFrequency.toFixed(2)}Hz</span>
                    </div>
                    <input
                      type="range"
                      className="studio-range w-full"
                      min={0.3}
                      max={4}
                      step={0.1}
                      value={selectedLayer.waveFrequency}
                      onChange={(e) => update({ waveFrequency: Number(e.target.value) })}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Exit animation</p>
              <select
                value={selectedLayer.exitPreset}
                onChange={(e) => update({ exitPreset: e.target.value as ExitPreset })}
                aria-label="Exit animation"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                {EXIT_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Exit duration</span>
                  <span className="font-mono-num">{selectedLayer.exitDuration.toFixed(2)}s</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0.1}
                  max={2.5}
                  step={0.05}
                  value={selectedLayer.exitDuration}
                  onChange={(e) => update({ exitDuration: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">
                Add keyframe at <span className="font-mono-num text-[#D9E86C]">{currentTime.toFixed(2)}s</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {KEYFRAME_PROPERTIES.map((prop) => {
                  const count = selectedLayer.keyframes?.[prop.key]?.length || 0;
                  return (
                    <button
                      key={prop.key}
                      type="button"
                      onClick={() => onAddKeyframeAtPlayhead(selectedLayer.id, prop.key)}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] hover:border-[#D9E86C] caption-5 text-[#C8C3B9] hover:text-[#F5F0E8] cursor-pointer"
                    >
                      <span className="truncate">{prop.label}</span>
                      <span className="flex items-center gap-0.5 text-[#D9E86C] font-mono-num">
                        <Diamond size={10} weight={count > 0 ? 'fill' : 'regular'} />
                        {count > 0 ? count : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Save motion as preset</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Preset name"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-4"
                />
                <button
                  type="button"
                  disabled={!presetName.trim() || savingPreset}
                  onClick={handleSavePreset}
                  aria-label="Save as preset"
                  className="px-2.5 py-1.5 rounded-lg bg-[#272727] border border-[#3E3E3E] text-[#D9E86C] hover:bg-[#313131] disabled:opacity-40 cursor-pointer"
                >
                  <BookmarkSimple size={16} />
                </button>
              </div>
            </div>
          </>
        )}

        {tab === 'effects' && (
          <>
            <div className="space-y-3">
              <p className="caption-3 text-[#C8C3B9]">Text outline</p>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedLayer.strokeColor}
                  onChange={(e) => update({ strokeColor: e.target.value })}
                  aria-label="Outline stroke color"
                  className="w-8 h-8 rounded border border-[#313131] bg-transparent cursor-pointer"
                />
                <div className="flex-1">
                  <div className="flex justify-between caption-5 text-[#969188] mb-1">
                    <span>Stroke width</span>
                    <span className="font-mono-num">{selectedLayer.strokeWidth}px</span>
                  </div>
                  <input
                    type="range"
                    className="studio-range w-full"
                    min={0}
                    max={14}
                    step={0.5}
                    value={selectedLayer.strokeWidth}
                    onChange={(e) => update({ strokeWidth: Number(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Shadow</p>
              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Shadow blur</span>
                  <span className="font-mono-num">{selectedLayer.shadowBlur}px</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0}
                  max={60}
                  step={1}
                  value={selectedLayer.shadowBlur}
                  onChange={(e) => update({ shadowBlur: Number(e.target.value) })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Offset X</span>
                  <input
                    type="number"
                    value={selectedLayer.shadowOffsetX}
                    onChange={(e) => update({ shadowOffsetX: Number(e.target.value) || 0 })}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
                <label className="block">
                  <span className="caption-5 text-[#969188] block mb-1">Offset Y</span>
                  <input
                    type="number"
                    value={selectedLayer.shadowOffsetY}
                    onChange={(e) => update({ shadowOffsetY: Number(e.target.value) || 0 })}
                    className="w-full px-2 py-1.5 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] font-mono-num caption-2"
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Blur and distortion</p>
              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Gaussian blur</span>
                  <span className="font-mono-num">{selectedLayer.blur.toFixed(1)}px</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={0}
                  max={30}
                  step={0.5}
                  value={selectedLayer.blur}
                  onChange={(e) => update({ blur: Number(e.target.value) })}
                />
              </div>
              <div>
                <div className="flex justify-between caption-5 text-[#969188] mb-1">
                  <span>Horizontal skew</span>
                  <span className="font-mono-num">{selectedLayer.skewX} deg</span>
                </div>
                <input
                  type="range"
                  className="studio-range w-full"
                  min={-35}
                  max={35}
                  step={1}
                  value={selectedLayer.skewX}
                  onChange={(e) => update({ skewX: Number(e.target.value) })}
                />
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-[#313131]">
              <p className="caption-3 text-[#C8C3B9]">Clip reveal and blend</p>
              <select
                value={selectedLayer.clipReveal}
                onChange={(e) => update({ clipReveal: e.target.value as ClipRevealMode })}
                aria-label="Clip reveal mask"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                <option value="none">No mask</option>
                <option value="bottom">Reveal from bottom</option>
                <option value="top">Reveal from top</option>
                <option value="left">Reveal from left</option>
                <option value="right">Reveal from right</option>
                <option value="center">Split from center</option>
              </select>

              <select
                value={selectedLayer.blendMode}
                onChange={(e) => update({ blendMode: e.target.value as BlendModeType })}
                aria-label="Blend mode"
                className="w-full px-2.5 py-2 rounded-lg border border-[#313131] bg-[#181818] text-[#F5F0E8] caption-2"
              >
                <option value="normal">Normal blend</option>
                <option value="screen">Screen</option>
                <option value="multiply">Multiply</option>
                <option value="difference">Difference</option>
              </select>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
