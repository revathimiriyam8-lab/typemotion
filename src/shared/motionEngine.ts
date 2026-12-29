import type {
  EasingType,
  EvaluatedLayerState,
  Keyframe,
  KeyframeProperty,
  ProjectDocument,
  TextLayer,
} from './types.ts';

/**
 * Clamp a number between min and max.
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Easing curve evaluators accepting progress t in [0, 1].
 */
export function evaluateEasing(t: number, easing: EasingType): number {
  const x = clamp(t, 0, 1);
  switch (easing) {
    case 'linear':
      return x;
    case 'easeOutExpo':
      return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case 'easeOutCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'easeOutQuart':
      return 1 - Math.pow(1 - x, 4);
    case 'easeOutBack': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
    case 'easeOutBounce': {
      const n1 = 7.5625;
      const d1 = 2.75;
      if (x < 1 / d1) {
        return n1 * x * x;
      } else if (x < 2 / d1) {
        const k = x - 1.5 / d1;
        return n1 * k * k + 0.75;
      } else if (x < 2.5 / d1) {
        const k = x - 2.25 / d1;
        return n1 * k * k + 0.9375;
      } else {
        const k = x - 2.625 / d1;
        return n1 * k * k + 0.984375;
      }
    }
    case 'spring': {
      const omega = 12;
      const decay = 6;
      return 1 - Math.exp(-decay * x) * Math.cos(omega * x);
    }
    default:
      return 1 - Math.pow(1 - x, 3);
  }
}

/**
 * Evaluate a single keyframe track at timeline time t.
 * Returns null if the track has no keyframes.
 */
export function evaluateKeyframeTrack(
  track: Keyframe[] | undefined,
  t: number
): number | null {
  if (!track || track.length === 0) return null;
  const sorted = [...track].sort((a, b) => a.time - b.time);
  if (t <= sorted[0].time) return sorted[0].value;
  if (t >= sorted[sorted.length - 1].time) return sorted[sorted.length - 1].value;

  for (let i = 0; i < sorted.length - 1; i++) {
    const k0 = sorted[i];
    const k1 = sorted[i + 1];
    if (t >= k0.time && t <= k1.time) {
      const span = k1.time - k0.time;
      if (span <= 0.0001) return k1.value;
      const raw = (t - k0.time) / span;
      const eased = evaluateEasing(raw, k1.easing || k0.easing || 'easeOutCubic');
      return k0.value + (k1.value - k0.value) * eased;
    }
  }
  return sorted[sorted.length - 1].value;
}

/**
 * Transform text content according to CSS textTransform.
 */
export function applyTextTransform(text: string, transform: TextLayer['textTransform']): string {
  switch (transform) {
    case 'uppercase':
      return text.toUpperCase();
    case 'lowercase':
      return text.toLowerCase();
    case 'capitalize':
      return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
    default:
      return text;
  }
}

/**
 * Compute deterministic layer visual state at composition time t (in seconds).
 * Used identically by the live preview canvas, PNG, GIF, WebM, and SVG exporters.
 */
export function evaluateLayer(layer: TextLayer, t: number): EvaluatedLayerState {
  const layerDuration = Math.max(0.05, layer.endTime - layer.startTime);
  const timeInLayer = t - layer.startTime;

  const isActiveWindow = layer.visible && t >= layer.startTime && t <= layer.endTime;

  // Base values from layer properties
  let x = layer.x;
  let y = layer.y;
  let rotation = layer.rotation;
  let scaleX = layer.scaleX;
  let scaleY = layer.scaleY;
  let opacity = layer.opacity;
  let letterSpacing = layer.letterSpacing;
  let blur = layer.blur;
  let skewX = layer.skewX;
  const skewY = layer.skewY;

  // Apply custom keyframe overrides if present
  const kf = layer.keyframes || {};
  const kfX = evaluateKeyframeTrack(kf.x, t);
  const kfY = evaluateKeyframeTrack(kf.y, t);
  const kfScale = evaluateKeyframeTrack(kf.scale, t);
  const kfRot = evaluateKeyframeTrack(kf.rotation, t);
  const kfOpacity = evaluateKeyframeTrack(kf.opacity, t);
  const kfTracking = evaluateKeyframeTrack(kf.letterSpacing, t);
  const kfBlur = evaluateKeyframeTrack(kf.blur, t);
  const kfSkewX = evaluateKeyframeTrack(kf.skewX, t);

  if (kfX !== null) x = kfX;
  if (kfY !== null) y = kfY;
  if (kfScale !== null) {
    scaleX = kfScale;
    scaleY = kfScale;
  }
  if (kfRot !== null) rotation = kfRot;
  if (kfOpacity !== null) opacity = kfOpacity;
  if (kfTracking !== null) letterSpacing = kfTracking;
  if (kfBlur !== null) blur = kfBlur;
  if (kfSkewX !== null) skewX = kfSkewX;

  let revealProgress = 1;
