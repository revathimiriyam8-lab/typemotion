import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './lib/useAuth.tsx';
import { api } from './lib/api.ts';
import { TEMPLATE_PROJECTS } from './shared/presets.ts';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { EditorPage } from './pages/EditorPage.tsx';
import { LegalPage } from './pages/LegalPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { ToastStack, type ToastMessage } from './components/Toast.tsx';

function AppRouter() {
  const { user, loading } = useAuth();
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: 'info' | 'success' | 'error', text: string) => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((nextPath: string) => {
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setRoute(nextPath);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [pathname, queryString] = route.split('?');
  const params = new URLSearchParams(queryString || '');

  const handleOpenTemplate = useCallback(
    async (templateId: string) => {
      if (!user) {
        navigate(`/auth?mode=register&template=${encodeURIComponent(templateId)}`);
        return;
      }
      const tpl = TEMPLATE_PROJECTS.find((t) => t.id === templateId);
      if (!tpl) {
        navigate('/dashboard');
