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
import { CalculusHubPage } from '../calculus-suite/CalculusHubPage';
import { ExploreWorkspace } from '../calculus-suite/ExploreWorkspace';
import { ExplainWorkspace } from '../calculus-suite/ExplainWorkspace';
import { DeriveWorkspace } from '../calculus-suite/DeriveWorkspace';
import { LabWorkspace } from '../calculus-suite/LabWorkspace';
import { PracticeWorkspace } from '../calculus-suite/PracticeWorkspace';
import { ReviewWorkspace } from '../calculus-suite/ReviewWorkspace';
import { WhiteboardGalleryPage } from '../whiteboard-scenarios/WhiteboardGalleryPage';
import { ExploreScenario } from '../whiteboard-scenarios/ExploreScenario';
import { DeriveScenario } from '../whiteboard-scenarios/DeriveScenario';
import { PracticeScenario } from '../whiteboard-scenarios/PracticeScenario';
import { ExperimentScenario } from '../whiteboard-scenarios/ExperimentScenario';
import { ReviewScenario } from '../whiteboard-scenarios/ReviewScenario';
import { LiquidGridWorkspace } from '../grid-liquid/LiquidGridWorkspace';
import { OnboardingDemoWorkspace } from '../onboarding-demo/OnboardingDemoWorkspace';
import { DesktopDownloadPage } from '../downloading/DesktopDownloadPage';
import { ClaudeAuthPage } from '../../components/auth/ClaudeAuthPage';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

const CANONICAL_PROTOTYPE_PATHS = new Set([
  '/toefl',
  '/toefl/components',
  '/toefl/vocabulary',
  '/toefl/reading',
  '/toefl/writing',
  '/toefl/speaking',
  '/toefl/mock-exam',
  '/toefl/report',
  '/toefl/concept-map',
  '/calculus/index',
  '/calculus/explore',
  '/calculus/explain',
  '/calculus/derive',
  '/calculus/lab',
  '/calculus/practice',
  '/calculus/review',
  '/whiteboard/index',
  '/whiteboard/explore',
  '/whiteboard/derive',
  '/whiteboard/practice',
  '/whiteboard/experiment',
  '/whiteboard/review',
  '/grid/liquid',
  '/onboarding',
  '/onboarding/en',
]);

const SELF_THEMED_PATHS = new Set(['/downloading', '/login', '/register']);

const LEGACY_ROUTE_REDIRECTS: Record<string, string> = {
  '/index': '/toefl',
  '/toefl/index': '/toefl',
  '/preview': '/toefl/components',
  '/wandering': '/toefl',
  '/wandering/components': '/toefl/components',
  '/wandering/vocabulary': '/toefl/vocabulary',
  '/wandering/reading': '/toefl/reading',
  '/wandering/writing': '/toefl/writing',
  '/wandering/speaking': '/toefl/speaking',
  '/wandering/mock-exam': '/toefl/mock-exam',
  '/wandering/report': '/toefl/report',
  '/wandering/concept-map': '/toefl/concept-map',
  '/wandering/recall': '/toefl/vocabulary',
  '/wandering/assessment': '/toefl/reading',
  '/wandering/production': '/toefl/speaking',
  '/wandering/simulation': '/toefl/mock-exam',
  '/wandering/review': '/toefl/report',
  '/wandering/exploration': '/toefl/concept-map',
  '/calculus': '/calculus/index',
  '/whiteboard': '/whiteboard/index',
  '/grid': '/grid/liquid',
  '/download': '/downloading',
  '/auth': '/login',
  '/signin': '/login',
  '/signup': '/register',
};

function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const trimmed = rawPath.replace(/\/+$/, '') || '/';
  return LEGACY_ROUTE_REDIRECTS[trimmed] || trimmed;
}

export const PrototypeSuiteRouter: React.FC = () => {
  const [pathname, setPathname] = useState<string>(() => {
    const raw = window.location.pathname.replace(/\/+$/, '') || '/';
    const canonical = normalizePathname(raw);
    if (canonical !== raw && LEGACY_ROUTE_REDIRECTS[raw]) {
      window.history.replaceState({}, '', canonical);
    }
    return canonical;
  });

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
      const raw = window.location.pathname.replace(/\/+$/, '') || '/';
      const canonical = normalizePathname(raw);
      if (canonical !== raw && LEGACY_ROUTE_REDIRECTS[raw]) {
        window.history.replaceState({}, '', canonical);
      }
      setPathname(canonical);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Only sync document theme when viewing a prototype route; `/` owns its own theme state in App.tsx
  useEffect(() => {
    if (!CANONICAL_PROTOTYPE_PATHS.has(pathname) || SELF_THEMED_PATHS.has(pathname)) return;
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
    const currentNormalized = normalizePathname(window.location.pathname);
    if (normalized !== currentNormalized || window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    // Re-sync localStorage theme in case App.tsx changed it while on `/`
    if (CANONICAL_PROTOTYPE_PATHS.has(normalized)) {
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
    case '/toefl':
      return (
        <PrototypeHubPage
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/components':
      return (
        <AtomicPreviewWorkbench
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/vocabulary':
      return (
        <VocabularyRecallCanvas
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/reading':
      return (
        <ReadingAssessmentWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/writing':
      return (
        <ExamSimulationWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
          initialTrack="writing-1"
        />
      );
    case '/toefl/speaking':
      return (
        <SpeakingStudioWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/mock-exam':
      return (
        <ExamSimulationWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/report':
      return (
        <PerformanceReviewWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/toefl/concept-map':
      return (
        <KnowledgeExplorationCanvas
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/index':
      return (
        <CalculusHubPage
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/explore':
      return (
        <ExploreWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/explain':
      return (
        <ExplainWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/derive':
      return (
        <DeriveWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/lab':
      return (
        <LabWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/practice':
      return (
        <PracticeWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/calculus/review':
      return (
        <ReviewWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/index':
      return (
        <WhiteboardGalleryPage
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/explore':
      return (
        <ExploreScenario
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/derive':
      return (
        <DeriveScenario
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/practice':
      return (
        <PracticeScenario
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/experiment':
      return (
        <ExperimentScenario
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/whiteboard/review':
      return (
        <ReviewScenario
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/grid/liquid':
      return (
        <LiquidGridWorkspace
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      );
    case '/onboarding':
      return <OnboardingDemoWorkspace onNavigate={navigate} initialLocale="zh" />;
    case '/onboarding/en':
      return <OnboardingDemoWorkspace onNavigate={navigate} initialLocale="en" />;
    case '/downloading':
      return <DesktopDownloadPage onNavigate={navigate} />;
    case '/login':
      return <ClaudeAuthPage initialMode="login" onNavigate={navigate} />;
    case '/register':
      return <ClaudeAuthPage initialMode="register" onNavigate={navigate} />;
    default:
      return <App />;
  }
};
