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

