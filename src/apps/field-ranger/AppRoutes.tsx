'use client';

import { Navigate, Route, Routes } from 'react-router-dom';

import { useMockStore } from '@field-ranger/hooks/useMockStore';
import { AppShell } from '@field-ranger/modules/appShell/AppShell';
import { AgentProfileScreen } from '@field-ranger/modules/agents/AgentProfileScreen';
import { AgentsDirectoryScreen } from '@field-ranger/modules/agents/AgentsDirectoryScreen';
import { MyProjectScreen } from '@field-ranger/modules/agentPortal/MyProjectScreen';
import { MyProjectsScreen } from '@field-ranger/modules/agentPortal/MyProjectsScreen';
import { ContactListDetailScreen } from '@field-ranger/modules/contacts/ContactListDetailScreen';
import { ContactsListsScreen } from '@field-ranger/modules/contacts/ContactsListsScreen';
import { LocationsScreen } from '@field-ranger/modules/locations/LocationsScreen';
import { CreateProjectScreen } from '@field-ranger/modules/projectWizard/CreateProjectScreen';
import { ProjectLayout } from '@field-ranger/modules/projects/ProjectLayout';
import { ProjectsScreen } from '@field-ranger/modules/projects/ProjectsScreen';
import { ProjectAgentDetailTab } from '@field-ranger/modules/projects/tabs/ProjectAgentDetailTab';
import { ProjectAgentsTab } from '@field-ranger/modules/projects/tabs/ProjectAgentsTab';
import { ProjectAiQcTab } from '@field-ranger/modules/projects/tabs/ProjectAiQcTab';
import { ProjectAnalyticsTab } from '@field-ranger/modules/projects/tabs/ProjectAnalyticsTab';
import { ProjectContactsTab } from '@field-ranger/modules/projects/tabs/ProjectContactsTab';
import { ProjectDisputesTab } from '@field-ranger/modules/projects/tabs/ProjectDisputesTab';
import { ProjectLocationsTab } from '@field-ranger/modules/projects/tabs/ProjectLocationsTab';
import { ProjectMediaTab } from '@field-ranger/modules/projects/tabs/ProjectMediaTab';
import { ProjectOverviewTab } from '@field-ranger/modules/projects/tabs/ProjectOverviewTab';
import { ProjectQualityTab } from '@field-ranger/modules/projects/tabs/ProjectQualityTab';
import { ProjectReviewTab } from '@field-ranger/modules/projects/tabs/ProjectReviewTab';
import { ProjectSettingsTab } from '@field-ranger/modules/projects/tabs/ProjectSettingsTab';
import { QualityControlShell } from '@field-ranger/modules/projects/tabs/QualityControlShell';
import { SettingsScreen } from '@field-ranger/modules/settings/SettingsScreen';

function IndexRedirect() {
  const { currentUser } = useMockStore();
  if (currentUser.role === 'FIELD_AGENT') {
    return <Navigate to="/my" replace />;
  }
  return <Navigate to="/projects" replace />;
}

function DefaultRedirect() {
  return <IndexRedirect />;
}

function ProjectTabIndexRedirect() {
  const { currentUser } = useMockStore();
  const segment =
    currentUser.role === 'QC_REVIEWER' ? 'quality-control/review' : 'overview';
  return <Navigate to={segment} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<IndexRedirect />} />
        <Route path="projects" element={<ProjectsScreen />} />
        <Route path="projects/create" element={<CreateProjectScreen />} />
        <Route path="projects/:projectId/*" element={<ProjectLayout />}>
          <Route index element={<ProjectTabIndexRedirect />} />
          <Route path="overview" element={<ProjectOverviewTab />} />
          <Route path="live" element={<Navigate to="../overview" replace />} />
          <Route path="locations" element={<ProjectLocationsTab />} />
          <Route path="agents" element={<ProjectAgentsTab />} />
          <Route path="agents/:agentId" element={<ProjectAgentDetailTab />} />
          <Route path="quality-control" element={<QualityControlShell />}>
            <Route index element={<Navigate to="review" replace />} />
            <Route path="review" element={<ProjectReviewTab />} />
            <Route path="ai" element={<ProjectAiQcTab />} />
          </Route>
          <Route path="review" element={<Navigate to="../quality-control/review" replace />} />
          <Route path="ai-qc" element={<Navigate to="../quality-control/ai" replace />} />
          <Route path="disputes" element={<ProjectDisputesTab />} />
          <Route path="contacts" element={<ProjectContactsTab />} />
          <Route path="settings" element={<ProjectSettingsTab />} />
          <Route path="quality" element={<ProjectQualityTab />} />
          <Route path="media" element={<ProjectMediaTab />} />
          <Route path="analytics" element={<ProjectAnalyticsTab />} />
        </Route>
        <Route path="agents" element={<AgentsDirectoryScreen />} />
        <Route path="agents/:agentId" element={<AgentProfileScreen />} />
        <Route path="reviewers" element={<Navigate to="/projects" replace />} />
        <Route path="locations" element={<LocationsScreen />} />
        <Route path="contacts" element={<ContactsListsScreen />} />
        <Route path="contacts/:listId" element={<ContactListDetailScreen />} />
        <Route
          path="contacts/:listId/upload"
          element={<ContactListDetailScreen />}
        />
        <Route path="settings" element={<SettingsScreen />} />
        <Route path="my" element={<MyProjectsScreen />} />
        <Route path="my/projects/:projectId" element={<MyProjectScreen />} />
        <Route path="*" element={<DefaultRedirect />} />
      </Route>
    </Routes>
  );
}