import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CaretDown,
  Diamond,
  DownloadSimple,
  Play,
  SlidersHorizontal,
  Stack,
  TextT,
} from '@phosphor-icons/react';
import { LandingNav } from '../components/LandingNav.tsx';
import { TaglineReveal } from '../components/TaglineReveal.tsx';
import { CompositionPreview } from '../components/CompositionPreview.tsx';
import { HERO_SHOWCASE_PROJECT, TEMPLATE_PROJECTS } from '../shared/presets.ts';
import type { AnimationPreset, ProjectDocument } from '../shared/types.ts';
import { useScrollReveal } from '../lib/useScrollReveal.ts';

interface LandingPageProps {
  isAuthenticated: boolean;
  onNavigate: (path: string) => void;
  onOpenTemplate: (templateId: string) => void;
}

const HERO_PRESET_SWITCHES: { id: AnimationPreset; label: string }[] = [
  { id: 'split-rise', label: 'Split rise' },
  { id: 'wave', label: 'Wave' },
  { id: 'reveal-wipe', label: 'Curtain wipe' },
  { id: 'blur-in', label: 'Focus pull' },
  { id: 'bounce', label: 'Bounce' },
];

const FAQ_ITEMS = [
  {
    q: 'Do I need external plugins or software to animate text?',
    a: 'No. TypeMotion runs entirely in your browser with a live canvas stage, a frame accurate timeline, and keyframe controls. Nothing else needs to be installed.',
  },
  {
    q: 'Which export formats actually work today?',
    a: 'You can download crisp PNG stills with optional transparent backgrounds, static or CSS animated SVG vectors, looping animated GIFs encoded directly in your browser, and WebM video clips where MediaRecorder is supported.',
  },
  {
    q: 'Where are my projects, accounts, and presets stored?',
    a: 'Every project, custom motion preset, account record, and setting is saved locally on the server in structured JSON files with atomic writes and automatic backup copies.',
  },
  {
    q: 'Can I edit individual keyframes and easing curves?',
    a: 'Yes. Each text layer supports keyframes for position, scale, rotation, opacity, tracking, blur, and skew. You can adjust timing on the timeline and switch easing between exponential, cubic, overshoot, bounce, spring, or linear curves.',
  },
  {
    q: 'What aspect ratios are available for posters and social video?',
    a: 'Start from 16:9 title cards, 1:1 square graphics, 4:5 motion posters, 9:16 vertical stories, 3:2 editorial slides, or enter any custom pixel dimension inside the studio inspector.',
  },
  {
    q: 'Does preview playback match what gets exported?',
    a: 'Yes. Both the live preview canvas and every exporter call the exact same deterministic animation engine using time in seconds, so timing and typography stay consistent.',
  },
  {
    q: 'Can I save and reuse my own animation styles?',
    a: 'Yes. Save any configured layer motion and keyframe setup as a named preset inside your library, then apply it to another layer or project with one click.',
  },
  {
    q: 'Is there a subscription fee or external API key required?',
    a: 'No. TypeMotion requires no API keys, no paid integrations, and no external cloud database to create, save, and export your motion compositions.',
  },
];

function RevealBlock({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const { ref, visible } = useScrollReveal();
  return (
    <div
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`reveal-section ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function LandingPage({ isAuthenticated, onNavigate, onOpenTemplate }: LandingPageProps) {
  const [heroPreset, setHeroPreset] = useState<AnimationPreset>('split-rise');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroTime, setHeroTime] = useState(0);

  const heroProject = useMemo<ProjectDocument>(() => {
    return {
      ...HERO_SHOWCASE_PROJECT,
      layers: HERO_SHOWCASE_PROJECT.layers.map((layer) =>
        layer.id === 'hero-l2'
          ? {
              ...layer,
              preset: heroPreset,
              enterDuration: heroPreset === 'wave' ? 0.45 : heroPreset === 'blur-in' ? 1.1 : 0.85,
              clipReveal: heroPreset === 'reveal-wipe' ? 'bottom' : 'none',
            }
          : layer
      ),
    };
  }, [heroPreset]);

  const specimenDocs = useMemo<ProjectDocument[]>(() => {
    return TEMPLATE_PROJECTS.slice(0, 4).map((tpl) => ({
      ...tpl,
      ownerId: 'system',
      createdAt: '',
      updatedAt: '',
    }));
  }, []);

  const primaryAction = () => {
    onNavigate(isAuthenticated ? '/dashboard' : '/auth?mode=register');
  };

  return (
    <div className="min-h-screen bg-[#181818] text-[#F5F0E8]">
      <LandingNav isAuthenticated={isAuthenticated} onNavigate={onNavigate} />

      <main id="main-content">
        {/* Hero */}
        <section className="pt-32 pb-20 px-4 sm:px-8">
          <div className="mx-auto max-w-[1200px]">
            <div className="max-w-[680px]">
              <h1 className="heading-1 hero-heading-gradient">
                Make words move
                <br />
                with editorial precision
              </h1>
              <p className="body-3 text-[#C8C3B9] mt-6 max-w-[600px]">
                A motion typography studio built for posters, title cards, quotes, and looping graphics. Edit every layer on a live canvas, shape curves on the timeline, and export real files from your browser.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={primaryAction}
                  className="button-md btn-press inline-flex items-center gap-2 bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] px-4 py-2 rounded-lg motion-color cursor-pointer"
                >
                  {isAuthenticated ? 'Open studio' : 'Start creating'}
                  <ArrowRight size={18} weight="bold" />
                </button>
                <span className="caption-2 text-[#969188]">
                  Free local workspace · PNG, SVG, GIF, and WebM exports
                </span>
              </div>
            </div>

            {/* Interactive live kinetic stage */}
            <div className="mt-12 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#313131]">
                <div className="flex items-center gap-3">
                  <span className="title-4 text-[#F5F0E8]">Live motion stage</span>
                  <span className="caption-4 text-[#969188] font-mono-num">
                    {heroTime.toFixed(2)}s / {heroProject.duration.toFixed(1)}s
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Preview motion preset">
                  {HERO_PRESET_SWITCHES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={heroPreset === item.id}
                      onClick={() => setHeroPreset(item.id)}
                      className={`button-xsm px-3 py-1.5 rounded-lg motion-color cursor-pointer whitespace-nowrap shrink-0 ${
                        heroPreset === item.id
                          ? 'bg-[#F5F0E8] text-[#171717]'
                          : 'text-[#C8C3B9] hover:text-[#F5F0E8] hover:bg-[#272727]'
                      }`}
                    >
                      {item.label}
                    </button>
