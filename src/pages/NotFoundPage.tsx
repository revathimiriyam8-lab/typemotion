import { ArrowLeft } from '@phosphor-icons/react';

export function NotFoundPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex items-center justify-center px-4">
      <main id="main-content" className="text-center max-w-[480px]">
        <p className="font-mono-num heading-1 text-[#D9E86C]">404</p>
        <h1 className="heading-4 text-[#F5F0E8] mt-4">This frame does not exist</h1>
        <p className="body-6 text-[#C8C3B9] mt-3">
          The page you opened may have been moved or removed. Return to the main canvas to keep working.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="button-md btn-press mt-8 inline-flex items-center gap-2 bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] px-4 py-2 rounded-lg motion-color cursor-pointer"
        >
          <ArrowLeft size={16} weight="bold" />
          Back to home
        </button>
      </main>
    </div>
  );
}
