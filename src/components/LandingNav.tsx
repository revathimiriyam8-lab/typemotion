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
