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
        return;
      }
      try {
        const { project } = await api.createProject({
          title: tpl.title,
          description: tpl.description,
          category: tpl.category,
          width: tpl.width,
          height: tpl.height,
          fps: tpl.fps,
          duration: tpl.duration,
          loop: tpl.loop,
          backgroundColor: tpl.backgroundColor,
          gridVisible: false,
          safeAreaVisible: false,
          layers: tpl.layers.map((l, idx) => ({
            ...l,
            id: `lyr_${Date.now()}_${idx}`,
          })),
        });
        navigate(`/editor/${project.id}`);
      } catch (err) {
        pushToast('error', err instanceof Error ? err.message : 'Could not open template.');
      }
    },
    [user, navigate, pushToast]
  );

  // Protected route guard
  if (!loading && (pathname === '/dashboard' || pathname.startsWith('/editor/')) && !user) {
    return (
      <>
        <AuthPage
          initialMode="login"
          onNavigate={navigate}
          onSuccess={() => navigate(route)}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  let view: React.ReactNode = null;

  if (pathname === '/' || pathname === '') {
    view = (
      <LandingPage
        isAuthenticated={Boolean(user)}
        onNavigate={navigate}
        onOpenTemplate={handleOpenTemplate}
      />
    );
  } else if (pathname === '/auth') {
    const mode = params.get('mode') === 'register' ? 'register' : 'login';
    const tpl = params.get('template');
    view = (
      <AuthPage
        initialMode={mode}
        onNavigate={navigate}
        onSuccess={() => {
          if (tpl) {
            handleOpenTemplate(tpl);
          } else {
            navigate('/dashboard');
          }
        }}
      />
    );
  } else if (pathname === '/dashboard') {
    view = loading ? (
      <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex items-center justify-center">
        <p className="body-5 text-[#C8C3B9]">Loading workspace...</p>
      </div>
    ) : (
      <DashboardPage
        onNavigate={navigate}
        onOpenProject={(id) => navigate(`/editor/${id}`)}
        onToast={pushToast}
      />
    );
  } else if (pathname.startsWith('/editor/')) {
    const projectId = pathname.slice('/editor/'.length);
    view = loading ? (
      <div className="min-h-screen bg-[#181818] text-[#F5F0E8] flex items-center justify-center">
        <p className="body-5 text-[#C8C3B9]">Loading studio...</p>
      </div>
    ) : (
      <EditorPage
        projectId={projectId}
        onBack={() => navigate('/dashboard')}
        onToast={pushToast}
      />
    );
  } else if (pathname === '/privacy') {
    view = <LegalPage kind="privacy" onNavigate={navigate} />;
  } else if (pathname === '/terms') {
    view = <LegalPage kind="terms" onNavigate={navigate} />;
  } else {
    view = <NotFoundPage onNavigate={navigate} />;
  }

  return (
    <>
      {view}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
