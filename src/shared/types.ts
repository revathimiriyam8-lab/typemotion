export type TextAlignMode = 'left' | 'center' | 'right';
export type TextTransformMode = 'none' | 'uppercase' | 'lowercase' | 'capitalize';
export type ClipRevealMode = 'none' | 'bottom' | 'top' | 'left' | 'right' | 'center';
export type BlendModeType = 'normal' | 'screen' | 'multiply' | 'difference';

export type AnimationPreset =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'scale-pop'
  | 'rotate-in'
  | 'reveal-wipe'
  | 'bounce'
  | 'wave'
  | 'typewriter'
  | 'blur-in'
  | 'split-rise'
  | 'custom';

export type ExitPreset =
  | 'none'
  | 'fade'
  | 'slide-up'
  | 'slide-down'
  | 'scale-out'
  | 'blur-out';

export type EasingType =
  | 'easeOutExpo'
  | 'easeOutCubic'
  | 'easeInOutCubic'
  | 'easeOutQuart'
  | 'easeOutBack'
  | 'easeOutBounce'
  | 'spring'
  | 'linear';

export type KeyframeProperty =
  | 'x'
  | 'y'
  | 'scale'
  | 'rotation'
  | 'opacity'
  | 'letterSpacing'
  | 'blur'
  | 'skewX';

export interface Keyframe {
  id: string;
  time: number; // seconds on composition timeline
  value: number;
  easing: EasingType;
}

export type KeyframeTrackMap = Partial<Record<KeyframeProperty, Keyframe[]>>;

export interface TextLayer {
  id: string;
  name: string;
  text: string;
  visible: boolean;
  locked: boolean;

  // Spatial
  x: number; // center x in composition pixels
  y: number; // center y in composition pixels
  width: number; // max box width in pixels
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
  opacity: number;

  // Typography
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number; // em units
  textAlign: TextAlignMode;
  textTransform: TextTransformMode;

  // Effects
  color: string;
  backgroundColor: string; // 'transparent' or hex
  backgroundPadding: number;
  strokeColor: string;
  strokeWidth: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  blur: number;
  skewX: number;
  skewY: number;
  clipReveal: ClipRevealMode;
  blendMode: BlendModeType;

  // Motion
  startTime: number;
  endTime: number;
  preset: AnimationPreset;
  enterDuration: number;
  exitPreset: ExitPreset;
  exitDuration: number;
  easing: EasingType;
  stagger: number;
  waveAmplitude: number;
  waveFrequency: number;
  keyframes: KeyframeTrackMap;
}

export type ProjectCategory = 'poster' | 'quote' | 'title' | 'social' | 'sequence';

export interface ProjectDocument {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: ProjectCategory;
  width: number;
  height: number;
  fps: number;
  duration: number;
  loop: boolean;
  backgroundColor: string;
  gridVisible: boolean;
  safeAreaVisible: boolean;
  layers: TextLayer[];
  starred?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MotionPresetItem {
  id: string;
  ownerId: string; // 'system' or user id
  name: string;
  description: string;
  category: 'entrance' | 'kinetic' | 'emphasis' | 'editorial';
  preset: AnimationPreset;
  enterDuration: number;
  exitPreset: ExitPreset;
  exitDuration: number;
  easing: EasingType;
  stagger: number;
  waveAmplitude: number;
  waveFrequency: number;
  clipReveal?: ClipRevealMode;
  keyframes?: KeyframeTrackMap;
  createdAt: string;
}

export interface UserSettings {
  theme: 'dark' | 'light';
  autoSave: boolean;
  defaultFps: number;
  defaultAspect: string;
  snapToGrid: boolean;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  settings: UserSettings;
  createdAt: string;
}

export interface EvaluatedCharOffset {
  char: string;
  xOffset: number;
  yOffset: number;
  opacity: number;
  scale: number;
  rotation: number;
}

export interface EvaluatedLayerState {
  visible: boolean;
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  letterSpacing: number;
  blur: number;
  skewX: number;
  skewY: number;
  // Progress [0..1] for clip reveal mask (1 = fully revealed)
  revealProgress: number;
  revealDirection: ClipRevealMode;
  // For typewriter effect
  visibleCharCount: number | null;
  // For per-character animations (wave / split-rise)
  perCharMode: 'none' | 'wave' | 'split-rise';
  timeInLayer: number;
  layerDuration: number;
  enterProgress: number;
}

export const CANVAS_ASPECT_PRESETS = [
  { id: '16:9', label: '16:9 Title card', width: 1280, height: 720 },
  { id: '1:1', label: '1:1 Square social', width: 1080, height: 1080 },
  { id: '4:5', label: '4:5 Motion poster', width: 960, height: 1200 },
  { id: '9:16', label: '9:16 Vertical story', width: 720, height: 1280 },
  { id: '3:2', label: '3:2 Editorial slide', width: 1200, height: 800 },
] as const;

export const STUDIO_FONTS = [
  { id: 'Manrope', label: 'Manrope', fallback: 'system-ui, sans-serif' },
  { id: 'Fraunces', label: 'Fraunces', fallback: 'Georgia, serif' },
  { id: 'Syne', label: 'Syne', fallback: 'system-ui, sans-serif' },
  { id: 'Oswald', label: 'Oswald', fallback: 'Impact, sans-serif' },
  { id: 'DM Serif Display', label: 'DM Serif Display', fallback: 'Georgia, serif' },
  { id: 'Geist Mono', label: 'Geist Mono', fallback: 'ui-monospace, monospace' },
] as const;

export const KEYFRAME_PROPERTIES: {
  key: KeyframeProperty;
  label: string;
  unit: string;
  step: number;
  min: number;
  max: number;
}[] = [
  { key: 'x', label: 'Position X', unit: 'px', step: 1, min: -1000, max: 3000 },
  { key: 'y', label: 'Position Y', unit: 'px', step: 1, min: -1000, max: 3000 },
  { key: 'scale', label: 'Scale', unit: 'x', step: 0.05, min: 0.1, max: 4 },
  { key: 'rotation', label: 'Rotation', unit: 'deg', step: 1, min: -360, max: 360 },
  { key: 'opacity', label: 'Opacity', unit: '', step: 0.05, min: 0, max: 1 },
  { key: 'letterSpacing', label: 'Tracking', unit: 'em', step: 0.01, min: -0.2, max: 0.6 },
  { key: 'blur', label: 'Blur', unit: 'px', step: 0.5, min: 0, max: 40 },
  { key: 'skewX', label: 'Skew X', unit: 'deg', step: 1, min: -45, max: 45 },
];
