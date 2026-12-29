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
  let revealDirection = layer.clipReveal;
  let visibleCharCount: number | null = null;
  let perCharMode: EvaluatedLayerState['perCharMode'] = 'none';

  const enterDur = Math.max(0.05, Math.min(layer.enterDuration, layerDuration));
  const rawEnter = clamp(timeInLayer / enterDur, 0, 1);
  const easedEnter = evaluateEasing(rawEnter, layer.easing);

  // Entrance preset animation
  switch (layer.preset) {
    case 'fade':
      opacity *= easedEnter;
      break;
    case 'slide-up':
      y += (1 - easedEnter) * 90;
      opacity *= clamp(rawEnter * 1.35, 0, 1);
      break;
    case 'slide-down':
      y -= (1 - easedEnter) * 90;
      opacity *= clamp(rawEnter * 1.35, 0, 1);
      break;
    case 'slide-left':
      x += (1 - easedEnter) * 140;
      opacity *= clamp(rawEnter * 1.35, 0, 1);
      break;
    case 'slide-right':
      x -= (1 - easedEnter) * 140;
      opacity *= clamp(rawEnter * 1.35, 0, 1);
      break;
    case 'scale-pop': {
      const s = 0.25 + easedEnter * 0.75;
      scaleX *= s;
      scaleY *= s;
      opacity *= clamp(rawEnter * 1.8, 0, 1);
      break;
    }
    case 'rotate-in':
      rotation += (1 - easedEnter) * -28;
      y += (1 - easedEnter) * 50;
      opacity *= clamp(rawEnter * 1.4, 0, 1);
      break;
    case 'reveal-wipe':
      revealProgress = easedEnter;
      if (revealDirection === 'none') {
        revealDirection = 'bottom';
      }
      opacity *= clamp(rawEnter * 2.5, 0, 1);
      break;
    case 'bounce': {
      const bounceVal = evaluateEasing(rawEnter, 'easeOutBounce');
      y -= (1 - bounceVal) * 140;
      opacity *= clamp(rawEnter * 3, 0, 1);
      break;
    }
    case 'wave':
      perCharMode = 'wave';
      opacity *= clamp(rawEnter * 2, 0, 1);
      break;
    case 'split-rise':
      perCharMode = 'split-rise';
      break;
    case 'typewriter': {
      const displayLen = applyTextTransform(layer.text, layer.textTransform).length;
      const typeDur = Math.max(0.2, enterDur);
      const p = clamp(timeInLayer / typeDur, 0, 1);
      visibleCharCount = Math.floor(p * (displayLen + 0.001));
      break;
    }
    case 'blur-in':
      blur += (1 - easedEnter) * 18;
      letterSpacing += (1 - easedEnter) * 0.14;
      opacity *= easedEnter;
      break;
    case 'none':
    case 'custom':
    default:
      break;
  }

  // Exit preset animation
  const exitDur = Math.max(0.05, Math.min(layer.exitDuration, layerDuration * 0.6));
  const exitStart = layer.endTime - exitDur;
  if (layer.exitPreset !== 'none' && t > exitStart && t <= layer.endTime) {
    const rawExit = clamp((t - exitStart) / exitDur, 0, 1);
    const easedExit = evaluateEasing(rawExit, 'easeOutCubic');
    switch (layer.exitPreset) {
      case 'fade':
        opacity *= 1 - easedExit;
        break;
      case 'slide-up':
        y -= easedExit * 70;
        opacity *= 1 - easedExit;
        break;
      case 'slide-down':
        y += easedExit * 70;
        opacity *= 1 - easedExit;
        break;
      case 'scale-out': {
        const s = 1 - easedExit * 0.45;
        scaleX *= s;
        scaleY *= s;
        opacity *= 1 - easedExit;
        break;
      }
      case 'blur-out':
        blur += easedExit * 16;
        opacity *= 1 - easedExit;
        break;
    }
  }

  return {
    visible: isActiveWindow && opacity > 0.002,
    x,
    y,
    rotation,
    scaleX,
    scaleY,
    opacity: clamp(opacity, 0, 1),
    letterSpacing,
    blur: Math.max(0, blur),
    skewX,
    skewY,
    revealProgress: clamp(revealProgress, 0, 1),
    revealDirection,
    visibleCharCount,
    perCharMode,
    timeInLayer,
    layerDuration,
    enterProgress: rawEnter,
  };
}

/**
 * Compute per-character offset for 'wave' and 'split-rise' modes.
 */
export function evaluateCharMotion(
  layer: TextLayer,
  state: EvaluatedLayerState,
  charIndex: number
): { yOffset: number; opacity: number; rotation: number } {
  if (state.perCharMode === 'wave') {
    const amp = layer.waveAmplitude || 18;
    const freq = layer.waveFrequency || 1.6;
    const phase = charIndex * 0.42;
    const yOffset = Math.sin(state.timeInLayer * freq * Math.PI * 2 - phase) * amp;
    const rotation = Math.cos(state.timeInLayer * freq * Math.PI * 2 - phase) * 4;
    return { yOffset, opacity: 1, rotation };
  }
  if (state.perCharMode === 'split-rise') {
    const stagger = layer.stagger || 0.04;
    const charStart = charIndex * stagger;
    const charDur = Math.max(0.25, layer.enterDuration * 0.65);
    const raw = clamp((state.timeInLayer - charStart) / charDur, 0, 1);
    const eased = evaluateEasing(raw, layer.easing);
    return {
      yOffset: (1 - eased) * layer.fontSize * 0.65,
      opacity: clamp(raw * 1.4, 0, 1),
      rotation: (1 - eased) * -8,
    };
  }
  return { yOffset: 0, opacity: 1, rotation: 0 };
}

/**
 * Helper to get the current base value of a keyframeable property on a layer.
 */
export function getLayerPropertyValue(layer: TextLayer, prop: KeyframeProperty): number {
  switch (prop) {
    case 'x': return Math.round(layer.x);
    case 'y': return Math.round(layer.y);
    case 'scale': return Number(layer.scaleX.toFixed(2));
    case 'rotation': return Math.round(layer.rotation);
    case 'opacity': return Number(layer.opacity.toFixed(2));
    case 'letterSpacing': return Number(layer.letterSpacing.toFixed(2));
    case 'blur': return Number(layer.blur.toFixed(1));
    case 'skewX': return Math.round(layer.skewX);
  }
}

/**
 * Format seconds as MM:SS.f or SS.ff timecode.
 */
export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  const whole = Math.floor(rem);
  const hundredths = Math.floor((rem - whole) * 100);
  if (mins > 0) {
    return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`;
  }
  return `${String(whole).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}s`;
}

/**
 * Wrap lines to fit within maxWidth on a Canvas 2D context.
 */
export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  letterSpacingPx: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  const measureWithSpacing = (str: string): number => {
    if (!str) return 0;
    const base = ctx.measureText(str).width;
    return base + Math.max(0, str.length - 1) * letterSpacingPx;
  };

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let currentLine = words[0] ?? '';

    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (measureWithSpacing(candidate) <= maxWidth || maxWidth <= 20) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

/**
 * Measure a text string accurately with extra letter spacing.
 */
export function measureSpacedText(
  ctx: CanvasRenderingContext2D,
  str: string,
  letterSpacingPx: number
): number {
  if (!str) return 0;
  return ctx.measureText(str).width + Math.max(0, str.length - 1) * letterSpacingPx;
}

/**
 * Render an entire TypeMotion composition frame onto a 2D Canvas context at time t.
 * Guarantees pixel-identical rendering across live preview, PNG, GIF, and WebM exports.
 */
export function renderCompositionToCanvas(
  ctx: CanvasRenderingContext2D,
  project: ProjectDocument,
  t: number,
  options?: {
    showGuides?: boolean;
    selectedLayerId?: string | null;
    transparentBackground?: boolean;
  }
): void {
  const { width, height } = project;
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Flat background fill (no gradients)
  if (!options?.transparentBackground) {
    ctx.fillStyle = project.backgroundColor || '#171717';
    ctx.fillRect(0, 0, width, height);
  }

  // Optional editor grid
  if (options?.showGuides && project.gridVisible) {
    ctx.save();
    ctx.strokeStyle =
      isLightColor(project.backgroundColor) ? 'rgba(23,23,23,0.08)' : 'rgba(245,240,232,0.08)';
    ctx.lineWidth = 1;
    const step = 80;
    for (let gx = step; gx < width; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, height);
      ctx.stroke();
    }
    for (let gy = step; gy < height; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(width, gy);
      ctx.stroke();
    }
    // Center crosshairs
    ctx.strokeStyle =
      isLightColor(project.backgroundColor) ? 'rgba(23,23,23,0.16)' : 'rgba(217,232,108,0.22)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.restore();
  }

  // Optional safe area box
  if (options?.showGuides && project.safeAreaVisible) {
    ctx.save();
    ctx.strokeStyle = 'rgba(240,160,192,0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    const mx = Math.round(width * 0.08);
    const my = Math.round(height * 0.08);
    ctx.strokeRect(mx, my, width - mx * 2, height - my * 2);
    ctx.restore();
  }

  // Draw layers from bottom to top
  for (const layer of project.layers) {
    const state = evaluateLayer(layer, t);
    if (!state.visible) continue;

    ctx.save();

    // Blend mode
    if (layer.blendMode && layer.blendMode !== 'normal') {
      ctx.globalCompositeOperation = layer.blendMode as GlobalCompositeOperation;
    }

    ctx.globalAlpha = state.opacity;
    ctx.translate(state.x, state.y);
    ctx.rotate((state.rotation * Math.PI) / 180);
    if (state.skewX !== 0 || state.skewY !== 0) {
      const tx = Math.tan((state.skewX * Math.PI) / 180);
      const ty = Math.tan((state.skewY * Math.PI) / 180);
      ctx.transform(1, ty, tx, 1, 0, 0);
    }
    ctx.scale(state.scaleX, state.scaleY);

    if (state.blur > 0.05) {
      ctx.filter = `blur(${state.blur.toFixed(2)}px)`;
    }

    const fontSpec = `${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}", Manrope, sans-serif`;
    ctx.font = fontSpec;
    ctx.textBaseline = 'middle';

    const letterSpacingPx = state.letterSpacing * layer.fontSize;
    const rawText = applyTextTransform(layer.text, layer.textTransform);
    const allLines = wrapTextLines(ctx, rawText, layer.width, letterSpacingPx);
    const lineH = layer.fontSize * layer.lineHeight;
    const totalHeight = allLines.length * lineH;

    // Determine bounding box for background plate & clip reveal mask
    let maxLineWidth = 0;
    for (const line of allLines) {
      const w = measureSpacedText(ctx, line, letterSpacingPx);
      if (w > maxLineWidth) maxLineWidth = w;
    }
    const pad = layer.backgroundColor && layer.backgroundColor !== 'transparent'
      ? Math.max(0, layer.backgroundPadding)
      : 0;
    const boxW = Math.max(maxLineWidth, 24) + pad * 2;
    const boxH = Math.max(totalHeight, layer.fontSize) + pad * 2;

    // Clip reveal mask
    if (state.revealDirection !== 'none' && state.revealProgress < 0.999) {
      const p = state.revealProgress;
      const maskPad = Math.max(layer.fontSize * 0.4, 24);
      const mx = -boxW / 2 - maskPad;
      const my = -boxH / 2 - maskPad;
      const mw = boxW + maskPad * 2;
      const mh = boxH + maskPad * 2;

      ctx.beginPath();
      if (state.revealDirection === 'bottom') {
        const ch = mh * p;
        ctx.rect(mx, my + mh - ch, mw, ch);
      } else if (state.revealDirection === 'top') {
        ctx.rect(mx, my, mw, mh * p);
      } else if (state.revealDirection === 'left') {
        ctx.rect(mx, my, mw * p, mh);
      } else if (state.revealDirection === 'right') {
        const cw = mw * p;
        ctx.rect(mx + mw - cw, my, cw, mh);
      } else if (state.revealDirection === 'center') {
        const ch = mh * p;
        ctx.rect(mx, my + (mh - ch) / 2, mw, ch);
      }
      ctx.clip();
    }

    // Optional solid background plate behind text
    if (layer.backgroundColor && layer.backgroundColor !== 'transparent') {
      ctx.save();
      ctx.fillStyle = layer.backgroundColor;
      ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
      ctx.restore();
    }

    // Shadow settings
    if (layer.shadowBlur > 0 || layer.shadowOffsetX !== 0 || layer.shadowOffsetY !== 0) {
      ctx.shadowColor = layer.shadowColor || 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = layer.shadowBlur;
      ctx.shadowOffsetX = layer.shadowOffsetX;
      ctx.shadowOffsetY = layer.shadowOffsetY;
    }

    // Track cumulative character index for typewriter / wave / split-rise
    let globalCharIndex = 0;

    allLines.forEach((line, lineIdx) => {
      const lineY = -totalHeight / 2 + lineH * lineIdx + lineH / 2;
      const lineW = measureSpacedText(ctx, line, letterSpacingPx);
      let startX = -lineW / 2;
      if (layer.textAlign === 'left') {
        startX = -layer.width / 2;
      } else if (layer.textAlign === 'right') {
        startX = layer.width / 2 - lineW;
      }

      const chars = Array.from(line);
      let cursorX = startX;

      for (let ci = 0; ci < chars.length; ci++) {
        const ch = chars[ci];
        const chWidth = ctx.measureText(ch).width;
        const idx = globalCharIndex++;

        if (state.visibleCharCount !== null && idx >= state.visibleCharCount) {
          cursorX += chWidth + letterSpacingPx;
          continue;
        }

        const charMotion = evaluateCharMotion(layer, state, idx);

        ctx.save();
        ctx.translate(cursorX + chWidth / 2, lineY + charMotion.yOffset);
        if (charMotion.rotation !== 0) {
          ctx.rotate((charMotion.rotation * Math.PI) / 180);
        }
        ctx.globalAlpha = state.opacity * charMotion.opacity;
        ctx.textAlign = 'center';

        if (layer.strokeWidth > 0) {
          ctx.strokeStyle = layer.strokeColor || '#F5F0E8';
          ctx.lineWidth = layer.strokeWidth;
          ctx.lineJoin = 'round';
          ctx.strokeText(ch, 0, 0);
        }

        ctx.fillStyle = layer.color || '#F5F0E8';
        ctx.fillText(ch, 0, 0);
        ctx.restore();

        cursorX += chWidth + letterSpacingPx;
      }
      // Account for newline in typewriter count
      if (lineIdx < allLines.length - 1) {
        globalCharIndex++;
      }
    });

    // Typewriter cursor block while typing
    if (
      layer.preset === 'typewriter' &&
      state.visibleCharCount !== null &&
      state.visibleCharCount <= rawText.length &&
      Math.floor(state.timeInLayer * 3) % 2 === 0
    ) {
      const lastLine = allLines[allLines.length - 1] || '';
      const lastW = measureSpacedText(ctx, lastLine, letterSpacingPx);
      ctx.save();
      ctx.filter = 'none';
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#D9E86C';
      const cursorLine = Math.min(
        allLines.length - 1,
        rawText.slice(0, state.visibleCharCount).split('\n').length - 1
      );
      const subText = rawText.slice(0, state.visibleCharCount).split('\n')[cursorLine] || '';
      const activeLineW = measureSpacedText(ctx, allLines[cursorLine] || '', letterSpacingPx);
      const subW = measureSpacedText(ctx, subText, letterSpacingPx);
      const cx =
        layer.textAlign === 'left'
          ? -layer.width / 2 + subW + 6
          : layer.textAlign === 'right'
            ? layer.width / 2 - activeLineW + subW + 6
            : -activeLineW / 2 + subW + 6;
      const cy = -totalHeight / 2 + lineH * cursorLine + lineH / 2 - layer.fontSize * 0.42;
      ctx.fillRect(cx || lastW / 2 + 6, cy, Math.max(4, layer.fontSize * 0.08), layer.fontSize * 0.84);
      ctx.restore();
    }

    ctx.restore();

    // Selection bounding box (editor only)
    if (options?.showGuides && options.selectedLayerId === layer.id) {
      ctx.save();
      ctx.translate(state.x, state.y);
      ctx.rotate((state.rotation * Math.PI) / 180);
      ctx.scale(state.scaleX, state.scaleY);
      const selW = Math.max(maxLineWidth, 64) + pad * 2 + 20;
      const selH = Math.max(totalHeight, layer.fontSize) + pad * 2 + 16;
      ctx.strokeStyle = '#D9E86C';
      ctx.lineWidth = 1.5 / Math.max(0.25, Math.min(state.scaleX, state.scaleY));
      ctx.strokeRect(-selW / 2, -selH / 2, selW, selH);

      // Corner handles
      const hs = 8 / Math.max(0.25, Math.min(state.scaleX, state.scaleY));
      const corners = [
        [-selW / 2, -selH / 2],
        [selW / 2, -selH / 2],
        [selW / 2, selH / 2],
        [-selW / 2, selH / 2],
      ];
      ctx.fillStyle = '#D9E86C';
      for (const [cx, cy] of corners) {
        ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export function isLightColor(hex: string): boolean {
  const clean = (hex || '#171717').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 155;
}
