import { useEffect, useRef, useState } from 'react';

const TAGLINE_LINES = [
  'Static type fades into the feed.',
  'Words with weight, timing, and rhythm',
  'hold attention without asking loudly.',
];

export function TaglineReveal() {
  const containerRef = useRef<HTMLElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const allWords = TAGLINE_LINES.flatMap((line, lineIdx) =>
    line.split(' ').map((word, wIdx) => ({
      word,
      key: `${lineIdx}-${wIdx}`,
      isLastInLine: wIdx === line.split(' ').length - 1,
      lineIdx,
    }))
  );

  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveCount(allWords.length);
      return;
    }

    let rafPending = false;
    const updateProgress = () => {
      rafPending = false;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Reveal starts when section enters lower 82% of viewport and completes near upper 30%
      const start = vh * 0.85;
      const end = vh * 0.25;
      const raw = (start - rect.top) / (start - end + rect.height * 0.35);
      const clamped = Math.max(0, Math.min(1, raw));
      setActiveCount(Math.round(clamped * allWords.length));
    };

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
