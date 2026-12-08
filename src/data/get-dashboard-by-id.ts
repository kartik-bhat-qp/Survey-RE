import { dashboardCatalog } from '@/data/dashboard-runtime';

export function getDashboardById(id: number) {
  return dashboardCatalog.list().find(dashboard => dashboard.id === id);
}
