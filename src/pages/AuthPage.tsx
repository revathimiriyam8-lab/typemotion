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
