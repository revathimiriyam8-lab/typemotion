import { useEffect, useRef } from 'react';
import { renderCompositionToCanvas } from '../shared/motionEngine.ts';
import type { ProjectDocument } from '../shared/types.ts';

interface CompositionPreviewProps {
  project: ProjectDocument;
  className?: string;
  autoPlay?: boolean;
  playOnHover?: boolean;
  staticTime?: number;
  showGuides?: boolean;
  onTimeUpdate?: (time: number) => void;
}

export function CompositionPreview({
  project,
  className = '',
  autoPlay = true,
  playOnHover = false,
  staticTime = 1.4,
  showGuides = false,
  onTimeUpdate,
}: CompositionPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoveredRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTs = performance.now();
    let mounted = true;
    const safeDur = Math.max(0.5, project.duration);

    const drawFrame = (t: number) => {
      const clampedT = Math.max(0, Math.min(safeDur, t));
      renderCompositionToCanvas(ctx, project, clampedT, {
        showGuides,
        selectedLayerId: null,
      });
      onTimeUpdate?.(clampedT);
    };

    const tick = (now: number) => {
      if (!mounted) return;
      const shouldRun =
        !prefersReduced && ((autoPlay && !playOnHover) || (playOnHover && hoveredRef.current));

      if (!shouldRun) {
        drawFrame(Math.min(staticTime, safeDur * 0.6));
        return;
      }

      const elapsed = (now - startTs) / 1000;
      const t = project.loop ? elapsed % safeDur : Math.min(elapsed, safeDur);
      drawFrame(t);
      rafId = requestAnimationFrame(tick);
    };

    // Draw initial frame immediately and redraw after webfonts settle
    drawFrame(Math.min(staticTime, safeDur * 0.6));
    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        if (mounted) {
          drawFrame(autoPlay && !prefersReduced ? 0.35 : Math.min(staticTime, safeDur * 0.6));
        }
      });
    }

    if (autoPlay && !playOnHover && !prefersReduced) {
      startTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    const handleEnter = () => {
      if (!playOnHover || prefersReduced) return;
      hoveredRef.current = true;
      startTs = performance.now();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    };

    const handleLeave = () => {
      if (!playOnHover) return;
      hoveredRef.current = false;
      cancelAnimationFrame(rafId);
      drawFrame(Math.min(staticTime, safeDur * 0.6));
    };

    canvas.addEventListener('pointerenter', handleEnter);
    canvas.addEventListener('pointerleave', handleLeave);

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerenter', handleEnter);
      canvas.removeEventListener('pointerleave', handleLeave);
    };
  }, [project, autoPlay, playOnHover, staticTime, showGuides, onTimeUpdate]);

  return (
    <canvas
      ref={canvasRef}
      width={project.width}
      height={project.height}
      aria-label={`${project.title} animation preview`}
      className={`block w-full h-full object-contain ${className}`}
    />
  );
}
