import React, { useCallback, useEffect, useState } from 'react';
import App from '../../App';
import { PrototypeHubPage } from './PrototypeHubPage';
import { VocabularyRecallCanvas } from './VocabularyRecallCanvas';
import { ReadingAssessmentWorkspace } from './ReadingAssessmentWorkspace';
import { SpeakingStudioWorkspace } from './SpeakingStudioWorkspace';
import { ExamSimulationWorkspace } from './ExamSimulationWorkspace';
import { PerformanceReviewWorkspace } from './PerformanceReviewWorkspace';
import { KnowledgeExplorationCanvas } from './KnowledgeExplorationCanvas';
import { AtomicPreviewWorkbench } from './AtomicPreviewWorkbench';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

const PROTOTYPE_PATHS = new Set([
  '/index',
  '/preview',
  '/wandering/recall',
  '/wandering/assessment',
  '/wandering/production',
  '/wandering/simulation',
  '/wandering/review',
  '/wandering/exploration',
]);

function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const trimmed = rawPath.replace(/\/+$/, '');
  return trimmed || '/';
}

export const PrototypeSuiteRouter: React.FC = () => {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePathname(window.location.pathname)
  );

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('learn_space_theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizePathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Only sync document theme when viewing a prototype route; `/` owns its own theme state in App.tsx
  useEffect(() => {
    if (!PROTOTYPE_PATHS.has(pathname)) return;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('learn_space_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [pathname, theme]);

  const navigate = useCallback((targetPath: string) => {
    const normalized = normalizePathname(targetPath);
    if (normalized !== normalizePathname(window.location.pathname)) {
      window.history.pushState({}, '', normalized);
    }
    // Re-sync localStorage theme in case App.tsx changed it while on `/`
    if (PROTOTYPE_PATHS.has(normalized)) {
      try {
        const saved = window.localStorage.getItem('learn_space_theme');
        if (saved === 'light' || saved === 'dark') {
          setTheme(saved);
        }
      } catch {
        // ignore
      }
    }
    setPathname(normalized);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  switch (pathname) {
    case '/index':
      return (
        <PrototypeHubPage
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/preview':
      return (
        <AtomicPreviewWorkbench
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/recall':
      return (
        <VocabularyRecallCanvas
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/assessment':
      return (
        <ReadingAssessmentWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/production':
      return (
        <SpeakingStudioWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/simulation':
      return (
        <ExamSimulationWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/review':
      return (
        <PerformanceReviewWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/wandering/exploration':
      return (
        <KnowledgeExplorationCanvas
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    default:
      return <App />;
  }
};
