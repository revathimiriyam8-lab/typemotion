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
