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
