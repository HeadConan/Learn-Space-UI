export const CORE_AUTH_PATHS = new Set(['/login', '/register']);

export const SELF_THEMED_PATHS = new Set(['/downloading', '/login', '/register']);

export const CANONICAL_PROTOTYPE_PATHS = new Set([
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

export const LEGACY_ROUTE_REDIRECTS: Record<string, string> = {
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

export function normalizePathname(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const trimmed = rawPath.replace(/\/+$/, '') || '/';
  return LEGACY_ROUTE_REDIRECTS[trimmed] || trimmed;
}
