import { useRef, useState } from 'react';
import { DownloadSimple, FileCode, FilmStrip, Image, X, FileText } from '@phosphor-icons/react';
import {
  exportCompositionToGIF,
  exportCompositionToSVG,
  exportCompositionToWebM,
  exportFrameToPNG,
  exportProjectToJSON,
  supportsWebMExport,
} from '../shared/exporters.ts';
import type { ProjectDocument } from '../shared/types.ts';

interface ExportModalProps {
  project: ProjectDocument;
  currentTime: number;
  onClose: () => void;
  onToast: (tone: 'info' | 'success' | 'error', text: string) => void;
}

type ExportFormat = 'png' | 'svg' | 'gif' | 'webm' | 'json';

export function ExportModal({ project, currentTime, onClose, onToast }: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('png');
  const [pngScale, setPngScale] = useState(1);
  const [transparent, setTransparent] = useState(false);
  const [svgAnimated, setSvgAnimated] = useState(true);
  const [gifFps, setGifFps] = useState(15);
  const [gifWidth, setGifWidth] = useState(640);
  const [webmFps, setWebmFps] = useState(30);

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const webmSupported = supportsWebMExport();

  const handleExport = async () => {
    setBusy(true);
    setProgress(0);
    setStatusLabel('Preparing canvas...');
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (format === 'png') {
        await exportFrameToPNG(project, currentTime, { scale: pngScale, transparent });
        onToast('success', 'PNG frame downloaded.');
      } else if (format === 'svg') {
        await exportCompositionToSVG(project, currentTime, { animated: svgAnimated, transparent });
        onToast('success', svgAnimated ? 'Animated SVG downloaded.' : 'SVG frame downloaded.');
      } else if (format === 'gif') {
        await exportCompositionToGIF(project, {
          fps: gifFps,
          maxWidth: gifWidth,
          signal: controller.signal,
          onProgress: (p, label) => {
            setProgress(p);
            setStatusLabel(label);
          },
        });
        onToast('success', 'Animated GIF downloaded.');
      } else if (format === 'webm') {
        await exportCompositionToWebM(project, {
          fps: webmFps,
          signal: controller.signal,
          onProgress: (p, label) => {
            setProgress(p);
            setStatusLabel(label);
          },
        });
        onToast('success', 'WebM video downloaded.');
      } else if (format === 'json') {
        exportProjectToJSON(project);
