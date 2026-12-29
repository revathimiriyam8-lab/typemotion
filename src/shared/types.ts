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
