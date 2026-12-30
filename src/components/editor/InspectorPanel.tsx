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
