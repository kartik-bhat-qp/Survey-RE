import type { AgentOrgRole } from '@field-ranger/types/models';

/** Single avatar placeholder color (Priya Kulkarni / sky). */
export const AGENT_AVATAR_COLOR = '#0ea5e9';

/** Reviewers directory avatar — matches WuChip success / Active. */
export const REVIEWER_AVATAR_COLOR = '#00690b';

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

/** Agents directory shows one role only. Prefer Field agent when both exist. */
export function primaryAgentRole(roles: AgentOrgRole[]): AgentOrgRole {
  if (roles.includes('FIELD_AGENT')) return 'FIELD_AGENT';
  return roles[0] ?? 'FIELD_AGENT';
}