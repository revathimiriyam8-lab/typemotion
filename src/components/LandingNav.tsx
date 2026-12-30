import { useState, useEffect } from 'react';
import { List, X } from '@phosphor-icons/react';

interface LandingNavProps {
  isAuthenticated: boolean;
  onNavigate: (path: string) => void;
}

const NAV_LINKS = [
  { label: 'Capabilities', href: '#capabilities' },
  { label: 'Specimens', href: '#specimens' },
  { label: 'Process', href: '#how-it-works' },
  { label: 'FAQ', href: '#faq' },
];

export function LandingNav({ isAuthenticated, onNavigate }: LandingNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleLink = (href: string) => {
    setMenuOpen(false);
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      <div className="fixed top-4 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
        <header className="pointer-events-auto flex items-center justify-between gap-8 px-4 py-2 rounded-2xl border border-[#313131] bg-[#181818]/85 backdrop-blur-md">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="title-3 font-semibold text-[#F5F0E8] whitespace-nowrap shrink-0 cursor-pointer"
          >
            TypeMotion
          </button>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(link.href);
                }}
                className="body-5 text-[#C8C3B9] hover:text-[#F5F0E8] motion-color whitespace-nowrap shrink-0"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/auth?mode=register')}
              className="button-sm btn-press bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] px-3 py-2 rounded-lg motion-color whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? 'Open studio' : 'Start creating'}
            </button>

            <button
              type="button"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg border border-[#313131] text-[#F5F0E8] hover:bg-[#272727] motion-color cursor-pointer"
            >
              <span
                className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ transform: menuOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
              >
                {menuOpen ? <X size={18} weight="bold" /> : <List size={18} weight="bold" />}
              </span>
            </button>
          </div>
        </header>
      </div>

      {/* Full-height mobile menu panel */}
      <div
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-40 md:hidden bg-[#181818]/96 backdrop-blur-xl transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <nav
          aria-label="Mobile"
          className="flex flex-col justify-center h-full px-8 gap-6"
        >
          {NAV_LINKS.map((link, idx) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleLink(link.href);
              }}
              className="heading-3 text-[#F5F0E8] hover:text-[#D9E86C] motion-base"
              style={{
                opacity: menuOpen ? 1 : 0,
                transform: menuOpen ? 'translateY(0px)' : 'translateY(24px)',
                transitionDelay: menuOpen ? `${Math.min(idx * 60, 240)}ms` : '0ms',
              }}
            >
              {link.label}
            </a>
          ))}
          <div
            className="pt-6 border-t border-[#313131] flex flex-col gap-3 motion-base"
            style={{
              opacity: menuOpen ? 1 : 0,
              transform: menuOpen ? 'translateY(0px)' : 'translateY(24px)',
              transitionDelay: menuOpen ? '300ms' : '0ms',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onNavigate(isAuthenticated ? '/dashboard' : '/auth?mode=login');
              }}
              className="button-md w-full py-3 px-4 rounded-lg border border-[#313131] text-[#F5F0E8] hover:bg-[#272727] motion-color text-center cursor-pointer"
            >
              {isAuthenticated ? 'Go to dashboard' : 'Sign in'}
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}
