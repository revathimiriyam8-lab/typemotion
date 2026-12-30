import { ArrowLeft } from '@phosphor-icons/react';

export function LegalPage({
  kind,
  onNavigate,
}: {
  kind: 'privacy' | 'terms';
  onNavigate: (path: string) => void;
}) {
  const isPrivacy = kind === 'privacy';
  return (
    <div className="min-h-screen bg-[#181818] text-[#F5F0E8] px-4 sm:px-8 py-12">
      <main id="main-content" className="mx-auto max-w-[720px]">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2 body-5 text-[#C8C3B9] hover:text-[#F5F0E8] mb-8 cursor-pointer"
        >
          <ArrowLeft size={16} />
          Back to TypeMotion
        </button>

        <h1 className="heading-2 text-[#F5F0E8]">
          {isPrivacy ? 'Privacy policy' : 'Terms of use'}
        </h1>
        <p className="caption-2 text-[#969188] mt-2">Last updated December 2026</p>

        <div className="mt-8 space-y-6 body-3 text-[#C8C3B9]">
          {isPrivacy ? (
