import type { TextAiDashboard } from '@/data/mock-text-ai-dashboards';

export const TEXT_AI_DASHBOARD_STORAGE_KEY = 'bi-stats-created-text-ai-dashboards';

export function getRuntimeTextAiDashboards(): TextAiDashboard[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(TEXT_AI_DASHBOARD_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TextAiDashboard[]) : [];
  } catch {
    return [];
  }
}

export function saveRuntimeTextAiDashboard(dashboard: TextAiDashboard): void {
  if (typeof window === 'undefined') return;
  const all = getRuntimeTextAiDashboards();
  const previous = all.find(d => d.id === dashboard.id);
  const existing = all.filter(d => d.id !== dashboard.id);
  const next = previous ? { ...dashboard, creationPreferences: dashboard.creationPreferences ? {
    ...dashboard.creationPreferences,
    censoredSubthemesEnabled: previous.creationPreferences?.censoredSubthemesEnabled ?? true,
  } : previous.creationPreferences } : dashboard;
  sessionStorage.setItem(TEXT_AI_DASHBOARD_STORAGE_KEY, JSON.stringify([next, ...existing]));
}
