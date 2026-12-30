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
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-xl overflow-hidden bg-[#131209] aspect-video">
                <CompositionPreview
                  project={heroProject}
                  autoPlay={true}
                  showGuides={true}
                  onTimeUpdate={setHeroTime}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Problem to solution */}
        <section className="py-20 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5">
                <p className="caption-3 text-[#F0A0C0] mb-3">Why TypeMotion exists</p>
                <h2 className="heading-3 text-[#F5F0E8]">
                  Full video suites bury typography under menus
                </h2>
              </div>
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-6">
                  <p className="title-3 text-[#F5F0E8]">Before</p>
                  <p className="body-6 text-[#C8C3B9] mt-2">
                    Setting up a single animated headline means waiting on heavy desktop renders, duplicating nested timelines, and exporting giant files just to test spacing.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#313131] bg-[#272727] p-6">
                  <p className="title-3 text-[#D9E86C]">With TypeMotion</p>
                  <p className="body-6 text-[#F5F0E8] mt-2">
                    Open a poster or title frame, drag your words into position, pick a motion preset or drop keyframes directly on the track, and export the moment the timing feels right.
                  </p>
                </div>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* Mandatory scroll-triggered tagline reveal */}
        <TaglineReveal />

        {/* Capabilities / Benefits Bento */}
        <section id="capabilities" className="py-24 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="max-w-[680px] mb-12">
              <p className="caption-3 text-[#D9E86C] mb-3">Studio capabilities</p>
              <h2 className="heading-2 text-[#F5F0E8]">
                Built specifically around type in motion
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
              <article className="md:col-span-4 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8 flex flex-col justify-between gap-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-[460px]">
                    <TextT size={28} className="text-[#D9E86C] mb-4" />
                    <h3 className="heading-5 text-[#F5F0E8]">Direct manipulation typography canvas</h3>
                    <p className="body-3 text-[#C8C3B9] mt-3">
                      Place, drag, rotate, and align independent text layers directly on any poster or cinema canvas. Tune font family, weight, tracking, line height, outlines, blur, shadows, and clip masks while watching motion live.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 pt-4 border-t border-[#313131] caption-2 text-[#969188]">
                  <span>Drag and drop positioning</span>
                  <span>Grid and safe area guides</span>
                  <span>Zoom and pan viewport</span>
                </div>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8 flex flex-col justify-between gap-6">
                <div>
                  <Stack size={28} className="text-[#F0A0C0] mb-4" />
                  <h3 className="heading-5 text-[#F5F0E8]">Structured layer control</h3>
                  <p className="body-6 text-[#C8C3B9] mt-3">
                    Reorder depth, rename tracks, duplicate blocks, toggle visibility, and lock finished type so you never nudge an aligned baseline.
                  </p>
                </div>
                <p className="caption-2 text-[#969188]">Independent timing per layer</p>
              </article>

              <article className="md:col-span-2 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8 flex flex-col justify-between gap-6">
                <div>
                  <SlidersHorizontal size={28} className="text-[#7771E8] mb-4" />
                  <h3 className="heading-5 text-[#F5F0E8]">Reusable motion presets</h3>
                  <p className="body-6 text-[#C8C3B9] mt-3">
                    Combine entrances, exits, staggered wave motion, typewriter cursors, and custom curves. Save your favorite timing recipes to your personal gallery.
                  </p>
                </div>
                <p className="caption-2 text-[#969188]">Eight starter recipes included</p>
              </article>

              <article className="md:col-span-4 rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8 flex flex-col justify-between gap-6">
                <div>
                  <Diamond size={28} className="text-[#D9E86C] mb-4" />
                  <h3 className="heading-5 text-[#F5F0E8]">Deterministic timeline and keyframe curves</h3>
                  <p className="body-3 text-[#C8C3B9] mt-3">
                    Trim start and end bars directly on the timeline, scrub frame by frame, and animate position, scale, rotation, opacity, tracking, blur, or skew with editable easing curves.
                  </p>
                </div>
                <div className="flex flex-wrap gap-6 pt-4 border-t border-[#313131] caption-2 text-[#969188]">
                  <span>Undo and redo history</span>
                  <span>Keyboard shortcuts</span>
                  <span>Exact loop playback</span>
                </div>
              </article>
            </div>
          </RevealBlock>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-24 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="max-w-[680px] mb-12">
              <p className="caption-3 text-[#F0A0C0] mb-3">How it works</p>
              <h2 className="heading-2 text-[#F5F0E8]">
                Three steps from copy to final render
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  title: 'Compose the frame',
                  body: 'Pick a canvas ratio like 16:9, 4:5, 1:1, or 9:16. Add text layers, set fonts and spacing, and arrange hierarchy directly on the stage.',
                },
                {
                  step: '02',
                  title: 'Choreograph the motion',
                  body: 'Choose a preset such as split rise, curtain wipe, wave, or typewriter, then fine tune timing bars, easing curves, and individual keyframes.',
                },
                {
                  step: '03',
                  title: 'Export real deliverables',
                  body: 'Download crisp PNG frames, animated SVG vectors, browser encoded GIF loops, or WebM video clips without leaving the workspace.',
                },
              ].map((item) => (
                <div key={item.step} className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8">
                  <p className="font-mono-num caption-1 text-[#D9E86C] mb-4">{item.step}.</p>
                  <h3 className="heading-5 text-[#F5F0E8]">{item.title}</h3>
                  <p className="body-6 text-[#C8C3B9] mt-3">{item.body}</p>
                </div>
              ))}
            </div>
          </RevealBlock>
        </section>

        {/* Live specimen gallery */}
        <section id="specimens" className="py-24 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
              <div className="max-w-[620px]">
                <p className="caption-3 text-[#D9E86C] mb-3">Playable templates</p>
                <h2 className="heading-2 text-[#F5F0E8]">
                  Hover to preview live compositions
                </h2>
              </div>
              <p className="caption-2 text-[#969188]">
                Click any specimen to open an editable copy inside the studio
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {specimenDocs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => onOpenTemplate(doc.id)}
                  className="group text-left rounded-2xl border border-[#313131] bg-[#1F1F1F] hover:border-[#D9E86C] p-3 motion-color flex flex-col gap-3 cursor-pointer"
                >
                  <div className="rounded-xl overflow-hidden bg-[#131209] aspect-[4/3] relative">
                    <CompositionPreview
                      project={doc}
                      autoPlay={false}
                      playOnHover={true}
                      staticTime={1.6}
                    />
                    <span className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-[#181818]/85 border border-[#313131] flex items-center justify-center text-[#F5F0E8] opacity-90 group-hover:bg-[#D9E86C] group-hover:text-[#171717] motion-color">
                      <Play size={14} weight="fill" />
                    </span>
                  </div>
                  <div className="px-1 pb-1">
                    <p className="title-4 text-[#F5F0E8]">{doc.title}</p>
                    <p className="caption-5 text-[#969188] mt-1 font-mono-num">
                      {doc.category} · {doc.width}x{doc.height} · {doc.duration}s
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </RevealBlock>
        </section>

        {/* Export format honesty table */}
        <section className="py-16 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-8">
              <div className="flex items-center gap-3 mb-6">
                <DownloadSimple size={24} className="text-[#F0A0C0]" />
                <h2 className="heading-5 text-[#F5F0E8]">Verified export capabilities</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[540px]">
                  <thead>
                    <tr className="border-b border-[#313131] caption-3 text-[#969188]">
                      <th className="py-3 pr-6">Format</th>
                      <th className="py-3 pr-6">Output type</th>
                      <th className="py-3 pr-6">Encoding method</th>
                      <th className="py-3">Best suited for</th>
                    </tr>
                  </thead>
                  <tbody className="body-6 text-[#C8C3B9]">
                    <tr className="border-b border-[#313131]">
                      <td className="py-3 pr-6 text-[#F5F0E8] font-medium">PNG</td>
                      <td className="py-3 pr-6">Raster still (1x or 2x)</td>
                      <td className="py-3 pr-6">Direct Canvas snapshot</td>
                      <td className="py-3">Poster proofs and overlays</td>
                    </tr>
                    <tr className="border-b border-[#313131]">
                      <td className="py-3 pr-6 text-[#F5F0E8] font-medium">SVG</td>
                      <td className="py-3 pr-6">Static or animated vector</td>
                      <td className="py-3 pr-6">Generated CSS keyframe markup</td>
                      <td className="py-3">Crisp web embeds and print</td>
                    </tr>
                    <tr className="border-b border-[#313131]">
                      <td className="py-3 pr-6 text-[#F5F0E8] font-medium">GIF</td>
                      <td className="py-3 pr-6">Looping animation</td>
                      <td className="py-3 pr-6">Local browser frame encoder</td>
                      <td className="py-3">Chats, docs, and social loops</td>
                    </tr>
                    <tr>
                      <td className="py-3 pr-6 text-[#F5F0E8] font-medium">WebM</td>
                      <td className="py-3 pr-6">Video clip (VP9 or VP8)</td>
                      <td className="py-3 pr-6">Browser MediaRecorder stream</td>
                      <td className="py-3">Title cards and reels</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-24 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-4">
                <p className="caption-3 text-[#7771E8] mb-3">Questions and answers</p>
                <h2 className="heading-3 text-[#F5F0E8]">
                  Details before you start
                </h2>
              </div>

              <div className="lg:col-span-8 flex flex-col gap-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.q}
                      className="rounded-xl border border-[#313131] bg-[#1F1F1F] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left cursor-pointer hover:bg-[#272727] motion-color"
                      >
                        <span className="title-3 text-[#F5F0E8]">{item.q}</span>
                        <CaretDown
                          size={18}
                          className="text-[#969188] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 pt-1 body-6 text-[#C8C3B9]">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* Final CTA */}
        <section className="py-24 px-4 sm:px-8">
          <RevealBlock className="mx-auto max-w-[1200px]">
            <div className="rounded-2xl border border-[#313131] bg-[#1F1F1F] p-10 sm:p-16 text-center flex flex-col items-center">
              <h2 className="heading-2 text-[#F5F0E8] max-w-[600px]">
                Bring your next headline to life
              </h2>
              <p className="body-3 text-[#C8C3B9] mt-4 max-w-[520px]">
                Create a free local account to save compositions, store custom animation presets, and export production ready frames immediately.
              </p>
              <button
                type="button"
                onClick={primaryAction}
                className="button-md btn-press mt-8 inline-flex items-center gap-2 bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] px-4 py-2 rounded-lg motion-color cursor-pointer"
              >
                {isAuthenticated ? 'Open studio' : 'Start creating'}
                <ArrowRight size={18} weight="bold" />
              </button>
            </div>
          </RevealBlock>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#313131] py-12 px-4 sm:px-8">
        <div className="mx-auto max-w-[1200px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="title-3 font-semibold text-[#F5F0E8]">TypeMotion</p>
            <p className="caption-5 text-[#969188] mt-1">Make Words Move · Local kinetic typography studio</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 caption-2 text-[#C8C3B9]">
            <button type="button" onClick={() => onNavigate('/auth?mode=login')} className="hover:text-[#F5F0E8] cursor-pointer">
              Sign in
            </button>
            <button type="button" onClick={() => onNavigate('/auth?mode=register')} className="hover:text-[#F5F0E8] cursor-pointer">
              Create account
            </button>
            <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[#F5F0E8] cursor-pointer">
              Privacy policy
            </button>
            <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[#F5F0E8] cursor-pointer">
              Terms of use
            </button>
          </nav>
        </div>
      </footer>
    </div>
  );
}
