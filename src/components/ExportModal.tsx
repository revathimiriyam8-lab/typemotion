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
        onToast('success', 'Project JSON downloaded.');
      }
      onClose();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setBusy(false);
      setProgress(0);
      setStatusLabel('');
      abortRef.current = null;
    }
  };

  const formatOptions: { id: ExportFormat; label: string; desc: string; icon: React.ReactNode }[] = [
    { id: 'png', label: 'PNG', desc: 'Current frame still', icon: <Image size={18} /> },
    { id: 'svg', label: 'SVG', desc: 'Vector markup', icon: <FileCode size={18} /> },
    { id: 'gif', label: 'GIF', desc: 'Looping animation', icon: <DownloadSimple size={18} /> },
    { id: 'webm', label: 'WebM', desc: webmSupported ? 'Recorded video' : 'Browser unsupported', icon: <FilmStrip size={18} /> },
    { id: 'json', label: 'JSON', desc: 'Editable project file', icon: <FileText size={18} /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#000000]/75 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-[540px] rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#313131]">
          <div>
            <h2 id="export-modal-title" className="heading-6 text-[#F5F0E8]">
              Export studio
            </h2>
            <p className="caption-5 text-[#969188] font-mono-num mt-0.5">
              {project.title} · {project.width}x{project.height} · {project.duration}s
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close export modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#969188] hover:text-[#F5F0E8] hover:bg-[#272727] cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
          {formatOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={busy || (opt.id === 'webm' && !webmSupported)}
              onClick={() => setFormat(opt.id)}
              className={`flex flex-col items-center gap-1 p-3 rounded-xl border text-center motion-color cursor-pointer disabled:opacity-40 ${
                format === opt.id
                  ? 'border-[#D9E86C] bg-[#272727] text-[#D9E86C]'
                  : 'border-[#313131] bg-[#181818] text-[#C8C3B9] hover:text-[#F5F0E8]'
              }`}
            >
              {opt.icon}
              <span className="caption-3">{opt.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 rounded-xl border border-[#313131] bg-[#181818] p-4 space-y-3 body-6 text-[#C8C3B9]">
          {format === 'png' && (
            <>
              <div className="flex items-center justify-between">
                <span>Resolution multiplier</span>
                <select
                  value={pngScale}
                  onChange={(e) => setPngScale(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8]"
                >
                  <option value={1}>1x ({project.width}x{project.height})</option>
                  <option value={2}>2x ({project.width * 2}x{project.height * 2})</option>
                </select>
              </div>
              <label className="flex items-center justify-between">
                <span>Transparent background</span>
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                  className="accent-[#D9E86C] w-4 h-4"
                />
              </label>
              <p className="caption-5 text-[#969188]">
                Exports playhead frame at {currentTime.toFixed(2)}s.
              </p>
            </>
          )}

          {format === 'svg' && (
            <>
              <label className="flex items-center justify-between">
                <span>Include CSS keyframe animation</span>
                <input
                  type="checkbox"
                  checked={svgAnimated}
                  onChange={(e) => setSvgAnimated(e.target.checked)}
                  className="accent-[#D9E86C] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Transparent background</span>
                <input
                  type="checkbox"
                  checked={transparent}
                  onChange={(e) => setTransparent(e.target.checked)}
                  className="accent-[#D9E86C] w-4 h-4"
                />
              </label>
            </>
          )}

          {format === 'gif' && (
            <>
              <div className="flex items-center justify-between">
                <span>Frame rate</span>
                <select
                  value={gifFps}
                  onChange={(e) => setGifFps(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8]"
                >
                  <option value={12}>12 fps (smaller)</option>
                  <option value={15}>15 fps (balanced)</option>
                  <option value={20}>20 fps (smooth)</option>
                </select>
              </div>
              <div className="flex items-center justify-between">
                <span>Max width</span>
                <select
                  value={gifWidth}
                  onChange={(e) => setGifWidth(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8]"
                >
                  <option value={480}>480 px</option>
                  <option value={640}>640 px</option>
                  <option value={800}>800 px</option>
                </select>
              </div>
              <p className="caption-5 text-[#969188]">
                Encoded locally in your browser using gifenc.
              </p>
            </>
          )}

          {format === 'webm' && (
            <>
              <div className="flex items-center justify-between">
                <span>Recording frame rate</span>
                <select
                  value={webmFps}
                  onChange={(e) => setWebmFps(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8]"
                >
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                  <option value={60}>60 fps</option>
                </select>
              </div>
              <p className="caption-5 text-[#969188]">
                Records {project.duration.toFixed(1)}s in real time via MediaRecorder.
              </p>
            </>
          )}

          {format === 'json' && (
            <p className="caption-2 text-[#C8C3B9]">
              Saves all layers, typography settings, animation presets, and keyframes so you can back up or reimport this composition later.
            </p>
          )}
        </div>

        {busy && (
          <div className="mt-4">
            <div className="flex items-center justify-between caption-5 text-[#C8C3B9] mb-1">
              <span>{statusLabel}</span>
              <span className="font-mono-num">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#313131] overflow-hidden">
              <div
                className="h-full bg-[#D9E86C] transition-all duration-150"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              if (busy) {
                abortRef.current?.abort();
              } else {
                onClose();
              }
            }}
            className="button-sm px-4 py-2 rounded-lg border border-[#313131] text-[#C8C3B9] hover:text-[#F5F0E8] hover:bg-[#272727] cursor-pointer"
          >
            {busy ? 'Cancel export' : 'Close'}
          </button>
          <button
            type="button"
            disabled={busy || (format === 'webm' && !webmSupported)}
            onClick={handleExport}
            className="button-sm btn-press inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] disabled:opacity-50 cursor-pointer"
          >
            <DownloadSimple size={16} weight="bold" />
            {busy ? 'Exporting...' : `Download ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
