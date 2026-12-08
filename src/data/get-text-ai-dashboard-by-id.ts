import { TEXT_AI_DASHBOARD_STORAGE_KEY } from '@/data/text-ai-dashboard-runtime';
import { createBiSessionCatalog } from '@/data/bi-session-catalog';
import {
  MOCK_TEXT_AI_DASHBOARDS,
  type TextAiDashboard,
} from '@/data/mock-text-ai-dashboards';

export const textAiDashboardCatalog = createBiSessionCatalog(TEXT_AI_DASHBOARD_STORAGE_KEY, MOCK_TEXT_AI_DASHBOARDS);

export function getTextAiDashboardById(id: number): TextAiDashboard | undefined {
  return textAiDashboardCatalog.list().find(dashboard => dashboard.id === id);
}
