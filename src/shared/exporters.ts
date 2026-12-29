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
