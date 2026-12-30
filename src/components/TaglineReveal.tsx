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
      requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [allWords.length]);

  let runningIndex = 0;

  return (
    <section
      ref={containerRef}
      aria-label="Design philosophy"
      className="py-24 px-4 sm:px-8"
    >
      <div className="mx-auto max-w-[1200px] border-t border-b border-[#313131] py-20">
        <p className="heading-2 max-w-[680px] text-[#F5F0E8]">
          {TAGLINE_LINES.map((line, lineIdx) => {
            const words = line.split(' ');
            return (
              <span key={lineIdx} className="block">
                {words.map((word, wIdx) => {
                  const idx = runningIndex++;
                  const isActive = idx < activeCount;
                  return (
                    <span
                      key={`${lineIdx}-${wIdx}`}
                      ref={(node) => {
                        wordRefs.current[idx] = node;
                      }}
                      className="tagline-word inline-block mr-[0.26em] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{ opacity: isActive ? 1 : 0.26 }}
                    >
                      {word}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
