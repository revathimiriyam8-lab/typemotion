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
            <>
              <p>
                TypeMotion stores your account name, email address, hashed password, preferences, projects, and custom presets in local JSON files inside this application workspace.
              </p>
              <p>
                Your content is never sent to external AI services, advertising networks, or third party analytics trackers. Exports such as PNG, SVG, GIF, and WebM are rendered directly inside your browser.
              </p>
              <p>
                Session tokens are stored as SHA 256 hashes on the server and delivered through HTTP only cookies. You may sign out or update your password at any time from your account settings.
              </p>
            </>
          ) : (
            <>
              <p>
                You retain full ownership of all typography compositions, custom presets, and exported media you create in TypeMotion.
              </p>
              <p>
                Starter templates and motion presets included with the workspace may be edited, duplicated, and exported for personal or commercial compositions without attribution requirements.
              </p>
              <p>
                This application writes projects to local JSON storage with automatic backup rotation. Use the Export JSON button inside the studio to keep portable copies of important projects.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
