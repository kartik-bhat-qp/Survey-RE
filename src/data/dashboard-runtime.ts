import { createBiSessionCatalog } from '@/data/bi-session-catalog';
import { MOCK_DASHBOARDS } from '@/data/mock-dashboards';

// Keep the key and array format used by previously created dashboards.
export const dashboardCatalog = createBiSessionCatalog('bi-lite-created-dashboards', MOCK_DASHBOARDS);
