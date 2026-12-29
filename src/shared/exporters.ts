import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import {
  applyTextTransform,
  evaluateLayer,
  renderCompositionToCanvas,
} from './motionEngine.ts';
import type { ProjectDocument, TextLayer } from './types.ts';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'typemotion-export'
  );
}

export function supportsWebMExport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof MediaRecorder === 'undefined') return false;
  const canvas = document.createElement('canvas');
  if (typeof canvas.captureStream !== 'function') return false;
  return (
    MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ||
    MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ||
    MediaRecorder.isTypeSupported('video/webm')
  );
}

/**
 * Wait until all fonts used in the project are loaded before rendering exports.
 */
async function ensureProjectFonts(project: ProjectDocument): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const loads = project.layers.map((layer) =>
    document.fonts
      .load(`${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}"`)
      .catch(() => undefined)
  );
  await Promise.all(loads);
  await document.fonts.ready;
}

/**
 * Export the current composition frame as a real PNG file.
 */
export async function exportFrameToPNG(
  project: ProjectDocument,
  time: number,
  options?: { scale?: number; transparent?: boolean }
): Promise<void> {
  await ensureProjectFonts(project);
  const scale = options?.scale ?? 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(project.width * scale);
  canvas.height = Math.round(project.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize 2D canvas context.');
  ctx.scale(scale, scale);

  renderCompositionToCanvas(ctx, project, time, {
    showGuides: false,
    selectedLayerId: null,
    transparentBackground: Boolean(options?.transparent),
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) throw new Error('PNG encoding failed.');
  triggerDownload(blob, `${sanitizeFilename(project.title)}-${time.toFixed(2)}s.png`);
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSvgKeyframes(
  layer: TextLayer,
  duration: number,
  index: number
): { animName: string; cssRule: string } {
  const animName = `tm_layer_${index}`;
  const samples = 16;
  const stops: string[] = [];

  for (let i = 0; i <= samples; i++) {
    const frac = i / samples;
    const t = frac * duration;
    const st = evaluateLayer(layer, t);
    const pct = (frac * 100).toFixed(1);
    const opacity = st.visible ? st.opacity.toFixed(3) : '0';
    const tx = st.x.toFixed(1);
    const ty = st.y.toFixed(1);
    const rot = st.rotation.toFixed(1);
    const sx = st.scaleX.toFixed(3);
    const sy = st.scaleY.toFixed(3);
    const skx = st.skewX.toFixed(1);
    stops.push(
      `${pct}% { opacity: ${opacity}; transform: translate(${tx}px, ${ty}px) rotate(${rot}deg) skewX(${skx}deg) scale(${sx}, ${sy}); }`
    );
  }

  return {
    animName,
    cssRule: `@keyframes ${animName} {\n${stops.join('\n')}\n}\n.${animName} { animation: ${animName} ${duration}s linear ${layer.startTime >= 0 ? '0s' : '0s'} infinite both; transform-origin: 0px 0px; }`,
  };
}

/**
 * Export composition as a real vector SVG (static at timestamp or animated with CSS keyframes).
 */
export async function exportCompositionToSVG(
  project: ProjectDocument,
  time: number,
  options?: { animated?: boolean; transparent?: boolean }
): Promise<void> {
  const animated = options?.animated ?? true;
  const { width, height, duration } = project;
  const styles: string[] = [];
  const defs: string[] = [];
  const elements: string[] = [];

  project.layers.forEach((layer, idx) => {
    const state = evaluateLayer(layer, time);
    if (!animated && !state.visible) return;

    const filterId = `tm_fx_${idx}`;
    const hasFilter = layer.shadowBlur > 0 || layer.blur > 0;
    if (hasFilter) {
      const parts: string[] = [];
      if (layer.blur > 0) {
        parts.push(`<feGaussianBlur in="SourceGraphic" stdDeviation="${layer.blur}" result="blurOut"/>`);
      }
      if (layer.shadowBlur > 0) {
        parts.push(
          `<feDropShadow dx="${layer.shadowOffsetX}" dy="${layer.shadowOffsetY}" stdDeviation="${(
            layer.shadowBlur / 2
          ).toFixed(2)}" flood-color="${escapeXml(layer.shadowColor || '#000000')}"/>`
        );
      }
      defs.push(`<filter id="${filterId}" x="-40%" y="-40%" width="180%" height="180%">${parts.join('')}</filter>`);
    }

    const rawText = applyTextTransform(layer.text, layer.textTransform);
    const lines = rawText.split('\n');
    const lineH = layer.fontSize * layer.lineHeight;
    const totalH = lines.length * lineH;
    const anchor =
      layer.textAlign === 'left' ? 'start' : layer.textAlign === 'right' ? 'end' : 'middle';
    const xBase =
      layer.textAlign === 'left'
        ? -layer.width / 2
        : layer.textAlign === 'right'
          ? layer.width / 2
          : 0;

    let transformAttr = `transform="translate(${state.x.toFixed(1)}, ${state.y.toFixed(1)}) rotate(${state.rotation.toFixed(1)}) skewX(${state.skewX.toFixed(1)}) scale(${state.scaleX.toFixed(3)}, ${state.scaleY.toFixed(3)})"`;
    let classAttr = '';
    let opacityAttr = `opacity="${state.opacity.toFixed(3)}"`;

    if (animated) {
      const { animName, cssRule } = buildSvgKeyframes(layer, Math.max(0.5, duration), idx);
      styles.push(cssRule);
      classAttr = `class="${animName}"`;
      transformAttr = '';
      opacityAttr = '';
    }

    const tspans = lines
      .map((line, lIdx) => {
        const ly = -totalH / 2 + lineH * lIdx + lineH / 2;
        const visibleText =
          !animated && state.visibleCharCount !== null
            ? line.slice(0, state.visibleCharCount)
            : line;
        return `<tspan x="${xBase}" y="${ly.toFixed(1)}">${escapeXml(visibleText)}</tspan>`;
      })
      .join('');

    const strokeAttrs =
      layer.strokeWidth > 0
        ? `stroke="${escapeXml(layer.strokeColor)}" stroke-width="${layer.strokeWidth}" paint-order="stroke"`
        : '';

    const bgRect =
      layer.backgroundColor && layer.backgroundColor !== 'transparent'
        ? (() => {
            const estW = Math.max(
              ...lines.map((l) => l.length * layer.fontSize * 0.62),
              120
            ) + layer.backgroundPadding * 2;
            const estH = totalH + layer.backgroundPadding * 2;
            return `<rect x="${(-estW / 2).toFixed(1)}" y="${(-estH / 2).toFixed(1)}" width="${estW.toFixed(1)}" height="${estH.toFixed(1)}" fill="${escapeXml(layer.backgroundColor)}" />`;
          })()
        : '';

    elements.push(
      `<g ${classAttr} ${transformAttr} ${opacityAttr} ${hasFilter ? `filter="url(#${filterId})"` : ''}>
        ${bgRect}
        <text
          text-anchor="${anchor}"
          dominant-baseline="central"
          font-family="${escapeXml(layer.fontFamily)}, Manrope, sans-serif"
          font-size="${layer.fontSize}"
          font-weight="${layer.fontWeight}"
          letter-spacing="${(state.letterSpacing * layer.fontSize).toFixed(2)}px"
          fill="${escapeXml(layer.color)}"
          ${strokeAttrs}
        >${tspans}</text>
      </g>`
    );
  });

  const bg = options?.transparent
    ? ''
    : `<rect width="${width}" height="${height}" fill="${escapeXml(project.backgroundColor || '#171717')}" />`;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <defs>${defs.join('\n')}</defs>
  ${styles.length > 0 ? `<style>${styles.join('\n')}</style>` : ''}
  ${bg}
  ${elements.join('\n  ')}
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(
    blob,
    `${sanitizeFilename(project.title)}${animated ? '-animated' : ''}.svg`
  );
}

/**
 * Export the full looping composition as an animated GIF using gifenc.
 */
export async function exportCompositionToGIF(
  project: ProjectDocument,
  options?: {
    fps?: number;
    maxWidth?: number;
    onProgress?: (progress: number, label: string) => void;
    signal?: AbortSignal;
  }
): Promise<void> {
  await ensureProjectFonts(project);
  const fps = Math.max(8, Math.min(24, options?.fps ?? 15));
  const maxWidth = options?.maxWidth ?? 640;
  const scale = Math.min(1, maxWidth / project.width);
  const outW = Math.max(64, Math.round(project.width * scale));
  const outH = Math.max(64, Math.round(project.height * scale));
  const totalFrames = Math.max(2, Math.round(project.duration * fps));
  const delayMs = Math.round(1000 / fps);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas context unavailable for GIF export.');

  const gif = GIFEncoder();

  for (let i = 0; i < totalFrames; i++) {
    if (options?.signal?.aborted) {
      throw new Error('Export cancelled.');
    }
    const t = (i / totalFrames) * project.duration;
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    renderCompositionToCanvas(ctx, project, t, {
      showGuides: false,
      selectedLayerId: null,
    });
    ctx.restore();

    const imageData = ctx.getImageData(0, 0, outW, outH);
    const palette = quantize(imageData.data, 128, { format: 'rgb565' });
    const indexed = applyPalette(imageData.data, palette, 'rgb565');
    gif.writeFrame(indexed, outW, outH, {
      palette,
      delay: delayMs,
      repeat: project.loop ? 0 : -1,
    });

    const pct = (i + 1) / totalFrames;
    options?.onProgress?.(pct, `Rendering frame ${i + 1} of ${totalFrames}`);
    // Yield to browser paint loop so progress bar updates smoothly
    if (i % 2 === 0) {
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  gif.finish();
  const bytes = gif.bytes();
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'image/gif',
  });
  triggerDownload(blob, `${sanitizeFilename(project.title)}.gif`);
}

/**
 * Export the full composition as a WebM video using MediaRecorder + captureStream.
 */
export async function exportCompositionToWebM(
  project: ProjectDocument,
  options?: {
    fps?: number;
    maxWidth?: number;
    onProgress?: (progress: number, label: string) => void;
    signal?: AbortSignal;
  }
): Promise<void> {
  if (!supportsWebMExport()) {
    throw new Error('WebM video recording is not supported in this browser. Try GIF or PNG instead.');
  }
  await ensureProjectFonts(project);

  const fps = Math.max(24, Math.min(60, options?.fps ?? 30));
  const maxWidth = options?.maxWidth ?? 1280;
  const scale = Math.min(1, maxWidth / project.width);
  const outW = Math.max(64, Math.round(project.width * scale));
  const outH = Math.max(64, Math.round(project.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable for WebM export.');

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
      ? 'video/webm;codecs=vp8'
      : 'video/webm';

  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  // Pre-render frame 0
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  renderCompositionToCanvas(ctx, project, 0, { showGuides: false });
  ctx.restore();

  const durationMs = Math.max(300, project.duration * 1000);

  await new Promise<void>((resolve, reject) => {
    let rafId = 0;
    const startTs = performance.now();

    const cleanup = () => {
      cancelAnimationFrame(rafId);
      stream.getTracks().forEach((tr) => tr.stop());
    };

    recorder.onstop = () => {
      cleanup();
      if (options?.signal?.aborted) {
        reject(new Error('Export cancelled.'));
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      triggerDownload(blob, `${sanitizeFilename(project.title)}.webm`);
      resolve();
    };

    recorder.onerror = () => {
      cleanup();
      reject(new Error('WebM recording failed.'));
    };

    recorder.start(100);

    const tick = (now: number) => {
      if (options?.signal?.aborted) {
        recorder.stop();
        return;
      }
      const elapsed = now - startTs;
      const t = Math.min(project.duration, elapsed / 1000);

      ctx.save();
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      renderCompositionToCanvas(ctx, project, t, { showGuides: false });
      ctx.restore();

      const pct = Math.min(1, elapsed / durationMs);
      options?.onProgress?.(pct, `Recording ${t.toFixed(1)}s of ${project.duration.toFixed(1)}s`);

      if (elapsed >= durationMs) {
        setTimeout(() => {
          if (recorder.state !== 'inactive') recorder.stop();
        }, 80);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}

/**
 * Download the project document as a portable JSON file.
 */
export function exportProjectToJSON(project: ProjectDocument): void {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(project.title)}.typemotion.json`);
}
