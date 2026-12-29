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

