import { useState, type FormEvent } from 'react';
import { ArrowLeft, WarningCircle } from '@phosphor-icons/react';
import { useAuth } from '../lib/useAuth.tsx';
import { HERO_SHOWCASE_PROJECT } from '../shared/presets.ts';
import { CompositionPreview } from '../components/CompositionPreview.tsx';

interface AuthPageProps {
  initialMode: 'login' | 'register';
  onSuccess: () => void;
  onNavigate: (path: string) => void;
}

export function AuthPage({ initialMode, onSuccess, onNavigate }: AuthPageProps) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'register' && password.length < 8) {
      setError('Choose a password with at least 8 characters.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#181818] text-[#F5F0E8] grid grid-cols-1 lg:grid-cols-12">
      {/* Form column */}
      <main id="main-content" className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 body-5 text-[#C8C3B9] hover:text-[#F5F0E8] cursor-pointer"
          >
            <ArrowLeft size={16} />
            Back to home
          </button>
          <span className="title-4 font-semibold text-[#F5F0E8]">TypeMotion</span>
        </div>

        <div className="mx-auto w-full max-w-[400px] py-12">
          <h1 className="heading-3 text-[#F5F0E8]">
            {mode === 'register' ? 'Create your studio account' : 'Sign in to TypeMotion'}
          </h1>
          <p className="body-6 text-[#C8C3B9] mt-2">
            {mode === 'register'
              ? 'New accounts include three editable starter compositions stored locally.'
              : 'Pick up your recent timelines, saved presets, and exports.'}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="caption-1 text-[#C8C3B9] block mb-1">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rina Takahashi"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] placeholder:text-[#6B665D] body-6 focus:border-[#D9E86C] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="caption-1 text-[#C8C3B9] block mb-1">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@studio.example"
                className="w-full px-3 py-2.5 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] placeholder:text-[#6B665D] body-6 focus:border-[#D9E86C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="caption-1 text-[#C8C3B9] block mb-1">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'At least 8 characters' : 'Enter password'}
                className="w-full px-3 py-2.5 rounded-lg border border-[#313131] bg-[#1F1F1F] text-[#F5F0E8] placeholder:text-[#6B665D] body-6 focus:border-[#D9E86C] focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 px-3 py-2.5 rounded-lg border border-[#F27C7C] bg-[#272727] text-[#F27C7C] caption-2"
              >
                <WarningCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="button-md btn-press mt-2 w-full py-2.5 px-4 rounded-lg bg-[#D9E86C] text-[#171717] hover:bg-[#C8D856] disabled:opacity-60 motion-color cursor-pointer"
            >
              {submitting
                ? 'Working...'
                : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#313131] flex items-center justify-between caption-2 text-[#C8C3B9]">
            <span>
              {mode === 'register' ? 'Already have an account?' : 'Need a workspace account?'}
            </span>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode(mode === 'register' ? 'login' : 'register');
              }}
              className="text-[#D9E86C] hover:underline font-semibold cursor-pointer"
            >
              {mode === 'register' ? 'Sign in' : 'Create account'}
            </button>
          </div>
        </div>

        <p className="caption-5 text-[#969188]">
          Passwords are salted and hashed locally. Sessions use HTTP only cookies.
        </p>
      </main>

      {/* Live motion artwork column */}
      <aside className="hidden lg:flex lg:col-span-7 items-center justify-center bg-[#131209] p-12 border-l border-[#313131]">
        <div className="w-full max-w-[760px]">
          <div className="rounded-2xl border border-[#313131] overflow-hidden aspect-video bg-[#131209]">
            <CompositionPreview project={HERO_SHOWCASE_PROJECT} autoPlay={true} />
          </div>
          <p className="caption-2 text-[#969188] mt-4">
            Live rendering preview powered by the same motion engine inside the studio editor.
          </p>
        </div>
      </aside>
    </div>
  );
}
