import type { AgentOrgRole } from '@field-ranger/types/models';

export function agentInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const AGENT_ROLE_LABEL: Record<AgentOrgRole, string> = {
  FIELD_AGENT: 'Field agent',
  QC_REVIEWER: 'QC reviewer',
};