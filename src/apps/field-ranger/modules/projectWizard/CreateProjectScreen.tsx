'use client';

import dynamic from 'next/dynamic';
import { format, isValid, parseISO } from 'date-fns';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AddToFieldTeamModal } from '@field-ranger/components/shared/AddToFieldTeamModal';
import { AgentStatusBadge } from '@field-ranger/components/shared/AgentStatusBadge';
import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { Stepper, type StepperStep } from '@field-ranger/components/shared/Stepper';
import {
  MOCK_SURVEYS,
  SURVEY_FOLDERS,
  clearWizardDraft,
  delay,
  generateProjectId,
  readWizardDraft,
  resendInvitation,
  saveWizardDraft,
  upsertProjectFromWizard,
} from '@field-ranger/data/mock-store';
import { useFrPageClass } from '@field-ranger/hooks/useFrBodyClass';
import { useMockStore } from '@field-ranger/hooks/useMockStore';
import type {
  Agent,
  AuditCapturePoint,
  AuditConfig,
  CollectionMode,
  CreateProjectWizardDraft,
  MockSurveyFolderId,
  MockSurveyOption,
  Project,
  QcAutonomy,
  QcConfig,
  ResponseMode,
  StudyType,
  WizardContactDraft,
} from '@field-ranger/types/models';

import { AddLocationModal } from './AddLocationModal';
import { WizardContactsStep } from './WizardContactsStep';
import {
  AUDIO_START_OPTIONS,
  CAPTURE_POINT_OPTIONS,
  DEFAULT_AUDIT,
  DEFAULT_QC,
  EMPTY_BASIC,
  WIZARD_STEPS,
  type WizardStepId,
  auditReviewLines,
  autonomyReviewLine,
  capturePreviewCount,
  formatDuration,
  formatRadiusLabel,
  getVisibleWizardSteps,
  initials,
  normalizeAudit,
  normalizeQc,
  parseDuration,
  qcChecksLine,
} from './wizardHelpers';
import styles from './CreateProjectScreen.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuTextarea = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTextarea })),
  { ssr: false },
);
const WuFormGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuFormGroup })),
  { ssr: false },
);
const WuLabel = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLabel })),
  { ssr: false },
);
const WuTable = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTable })),
  { ssr: false },
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToggle })),
  { ssr: false },
);
const WuSlider = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSlider })),
  { ssr: false },
);
const WuChip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuChip })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false },
);
const WuDatePicker = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuDatePicker })),
  { ssr: false },
);
const WuCard = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCard })),
  { ssr: false },
);
const WuCardHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCardHeader })),
  { ssr: false },
);
const WuHeading = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuHeading })),
  { ssr: false },
);
const WuSubtext = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSubtext })),
  { ssr: false },
);
const WuText = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuText })),
  { ssr: false },
);
const WuAlert = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAlert })),
  { ssr: false },
);
const WuAvatar = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuAvatar })),
  { ssr: false },
);
const WuRadioGroup = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuRadioGroup })),
  { ssr: false },
);

type SurveyFolder = MockSurveyFolderId;

const SURVEY_PAGE_SIZE = 100;

type SurveyChipStyle = {
  color?: 'success' | 'warning' | 'danger';
  variant: 'primary' | 'secondary';
};

function surveyStatusChip(status: MockSurveyOption['status']): SurveyChipStyle {
  switch (status) {
    case 'Active':
    case 'Published':
      return { color: 'success', variant: 'primary' };
    case 'Draft':
      return { variant: 'secondary' };
    case 'Paused':
      return { color: 'danger', variant: 'primary' };
    case 'Completed':
      return { variant: 'secondary' };
    default:
      return { color: 'warning', variant: 'primary' };
  }
}

function AgentAvatar({ name, color }: { name: string; color: string }) {
  return (
    <WuAvatar
      size="sm"
      alt={name}
      fallback={initials(name)}
      style={{ backgroundColor: color, color: '#fff' }}
    />
  );
}

function surveyStatusLabel(status: MockSurveyOption['status']): string {
  return status === 'Published' ? 'Active' : status;
}

type SelectOption = { value: string; label: string };

function parseWizardDate(value: string | null | undefined): Date | undefined {
  if (!value) return undefined;
  const parsed = parseISO(value.length === 10 ? `${value}T00:00:00` : value);
  return isValid(parsed) ? parsed : undefined;
}

function formatWizardDate(date?: Date): string | null {
  if (!date || !isValid(date)) return null;
  return format(date, 'yyyy-MM-dd');
}

const STUDY_TYPE_OPTIONS: {
  value: StudyType;
  title: string;
  description: string;
}[] = [
  {
    value: 'SINGLE',
    title: 'Single survey',
    description: 'One response per contact',
  },
  {
    value: 'LONGITUDINAL',
    title: 'Longitudinal / Case-Based',
    description: 'Multiple visits per contact',
  },
];

const COLLECTION_MODE_OPTIONS: {
  value: CollectionMode;
  title: string;
  description: string;
}[] = [
  {
    value: 'OPEN',
    title: 'Open / Intercept',
    description: 'Anyone in the field',
  },
  {
    value: 'ASSIGNED',
    title: 'Assigned',
    description: 'Predefined contacts',
  },
];

const RESPONSE_MODE_OPTIONS: {
  value: ResponseMode;
  title: string;
  description: string;
  comingSoon?: boolean;
}[] = [
  {
    value: 'NONE',
    title: 'None',
    description: 'No response target for this project',
  },
  {
    value: 'OPEN',
    title: 'Open',
    description: 'Set a total response target',
  },
  {
    value: 'QUOTA',
    title: 'Quotas',
    description: 'Question-based or criteria-based quotas from QuestionPro',
    comingSoon: true,
  },
];

const STUDY_TYPE_INFO =
  'Single survey collects one response per contact. Longitudinal / Case-Based tracks multiple visits for the same contact over time.';

const COLLECTION_MODE_INFO =
  'Open / Intercept lets agents interview anyone in the field without a contact list. Assigned uses predefined contacts for recruitment.';

const RESPONSES_INFO =
  'None skips a target. Open sets one overall target for completed responses. Quotas balance sample by question answers or multi-question criteria in QuestionPro Quota Management.';

function initFromProject(
  project: Project,
  projectContacts: WizardContactDraft[],
): {
  basic: CreateProjectWizardDraft['basicDetails'];
  surveyId: string | null;
  agentIds: string[];
  locationIds: string[];
  agentLocationMap: Record<string, string[]>;
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
  wizardContacts: WizardContactDraft[];
} {
  return {
    basic: {
      name: project.name,
      description: project.description,
      studyType: project.studyType,
      collectionMode: project.collectionMode,
      responseMode: 'NONE',
      responseTarget: null,
      startDate: project.startDate,
      endDate: project.endDate,
    },
    surveyId: project.questionproSurveyId,
    agentIds: [...project.agentIds],
    locationIds: [...project.locationIds],
    agentLocationMap: { ...(project.agentLocationMap ?? {}) },
    auditConfig: normalizeAudit(project.auditConfig),
    qcConfig: normalizeQc(project.qcConfig),
    wizardContacts: projectContacts,
  };
}

export function CreateProjectScreen() {
  useFrPageClass('fr-create-project-page');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useWuShowToast();
  const { projects, agents, locations, contacts: storeContacts } = useMockStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const draftParam = searchParams.get('draft');
  const existingProject = useMemo(
    () => (draftParam ? projects.find((p) => p.id === draftParam) ?? null : null),
    [draftParam, projects],
  );

  const [projectId, setProjectId] = useState(() => draftParam ?? generateProjectId());
  const [stepIndex, setStepIndex] = useState(0);
  const [invalidSteps, setInvalidSteps] = useState<Set<WizardStepId>>(new Set());
  const [busy, setBusy] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const [basic, setBasic] = useState<CreateProjectWizardDraft['basicDetails']>({ ...EMPTY_BASIC });
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [auditConfig, setAuditConfig] = useState<AuditConfig>({ ...DEFAULT_AUDIT });
  const [qcConfig, setQcConfig] = useState<QcConfig>({ ...DEFAULT_QC });
  const [agentIds, setAgentIds] = useState<string[]>([]);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [agentLocationMap, setAgentLocationMap] = useState<Record<string, string[]>>({});
  const [wizardContacts, setWizardContacts] = useState<WizardContactDraft[]>([]);

  const [surveyFolder, setSurveyFolder] = useState<SurveyFolder>('my-surveys');
  const [surveySearch, setSurveySearch] = useState('');
  const [surveyPage, setSurveyPage] = useState(0);
  const [agentSearch, setAgentSearch] = useState('');
  const [addAgentOpen, setAddAgentOpen] = useState(false);
  const [addLocationOpen, setAddLocationOpen] = useState(false);

  const visibleSteps = useMemo(
    () => getVisibleWizardSteps(basic.collectionMode),
    [basic.collectionMode],
  );
  const currentStepId = visibleSteps[stepIndex]?.id ?? 'basic';
  const isReview = currentStepId === 'review';
  const stepIndexForId = useCallback(
    (id: WizardStepId) => visibleSteps.findIndex((s) => s.id === id),
    [visibleSteps],
  );

  const selectedSurvey = useMemo(
    () => MOCK_SURVEYS.find((s) => s.id === surveyId) ?? null,
    [surveyId],
  );

  useEffect(() => {
    const stored = readWizardDraft();
    const projectContactDrafts: WizardContactDraft[] = existingProject
      ? storeContacts
          .filter((c) => c.projectId === existingProject.id)
          .map((c) => ({
            id: c.id,
            name: c.name,
            phone: c.phone,
            email: c.email,
            assignedAgentId: c.assignedAgentId,
          }))
      : [];
    const hydrated = existingProject
      ? initFromProject(existingProject, projectContactDrafts)
      : null;

    if (stored && (stored.projectId === draftParam || !draftParam)) {
      setProjectId(stored.projectId ?? projectId);
      setBasic({
        ...EMPTY_BASIC,
        ...(stored.basicDetails ?? {}),
        responseMode: stored.basicDetails?.responseMode ?? EMPTY_BASIC.responseMode,
        responseTarget:
          stored.basicDetails?.responseTarget === undefined
            ? EMPTY_BASIC.responseTarget
            : stored.basicDetails.responseTarget,
      });
      setSurveyId(stored.surveyId);
      setAgentIds(stored.agentIds ?? []);
      setLocationIds(stored.locationIds ?? []);
      setAgentLocationMap(stored.agentLocationMap ?? {});
      setWizardContacts(stored.wizardContacts ?? []);
      setAuditConfig(normalizeAudit(stored.auditConfig));
      setQcConfig(normalizeQc(stored.qcConfig));
      const mode = stored.basicDetails?.collectionMode ?? EMPTY_BASIC.collectionMode;
      const stepsForDraft = getVisibleWizardSteps(mode);
      const draftStepId = WIZARD_STEPS[stored.currentStep]?.id;
      const mappedIndex = draftStepId
        ? stepsForDraft.findIndex((s) => s.id === draftStepId)
        : stored.currentStep;
      setStepIndex(
        Math.min(
          Math.max(0, mappedIndex >= 0 ? mappedIndex : stored.currentStep),
          Math.max(0, stepsForDraft.length - 1),
        ),
      );
    } else if (hydrated) {
      setBasic(hydrated.basic);
      setSurveyId(hydrated.surveyId);
      setAgentIds(hydrated.agentIds);
      setLocationIds(hydrated.locationIds);
      setAgentLocationMap(hydrated.agentLocationMap);
      setWizardContacts(hydrated.wizardContacts);
      setAuditConfig(hydrated.auditConfig);
      setQcConfig(hydrated.qcConfig);
      const stepsForProject = getVisibleWizardSteps(hydrated.basic.collectionMode);
      setStepIndex(
        existingProject?.wizardStep
          ? Math.min(
              Math.max(0, existingProject.wizardStep - 1),
              Math.max(0, stepsForProject.length - 1),
            )
          : 0,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftParam, existingProject?.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stepIndex]);

  useEffect(() => {
    setSurveyPage(0);
  }, [surveyFolder, surveySearch]);

  const applyCollectionMode = (mode: CollectionMode) => {
    const currentId = visibleSteps[stepIndex]?.id ?? 'basic';
    setBasic((b) => ({ ...b, collectionMode: mode }));
    if (mode === 'OPEN') {
      setWizardContacts([]);
      setInvalidSteps((prev) => {
        const next = new Set(prev);
        next.delete('contacts');
        return next;
      });
    }
    const nextSteps = getVisibleWizardSteps(mode);
    const keepId = currentId === 'contacts' && mode === 'OPEN' ? 'qc' : currentId;
    const nextIdx = nextSteps.findIndex((s) => s.id === keepId);
    setStepIndex(nextIdx >= 0 ? nextIdx : 0);
  };

  const persistDraft = useCallback(() => {
    const absoluteStep = Math.max(
      0,
      WIZARD_STEPS.findIndex((s) => s.id === currentStepId),
    );
    const draft: CreateProjectWizardDraft = {
      projectId,
      currentStep: absoluteStep,
      basicDetails: basic,
      surveyId,
      auditConfig,
      qcConfig,
      agentIds,
      locationIds,
      agentLocationMap,
      wizardContacts,
      savedAt: new Date().toISOString(),
    };
    saveWizardDraft(draft);
  }, [
    agentIds,
    agentLocationMap,
    auditConfig,
    basic,
    currentStepId,
    locationIds,
    projectId,
    qcConfig,
    surveyId,
    wizardContacts,
  ]);

  const validateStep = useCallback(
    (stepId: WizardStepId): string | null => {
      if (stepId === 'basic' && !basic.name.trim()) return 'Project name is required.';
      if (stepId === 'survey' && !surveyId) return 'Please select a survey.';
      return null;
    },
    [basic.name, surveyId],
  );

  const stepValid = useMemo(() => {
    if (currentStepId === 'basic') return Boolean(basic.name.trim());
    if (currentStepId === 'survey') return Boolean(surveyId);
    return true;
  }, [basic.collectionMode, basic.name, currentStepId, surveyId, wizardContacts]);

  const stepperSteps = useMemo((): StepperStep[] => {
    return visibleSteps.map((step, index) => {
      let state: StepperStep['state'] = 'pending';
      if (index < stepIndex) state = invalidSteps.has(step.id) ? 'invalid' : 'completed';
      if (index === stepIndex) state = invalidSteps.has(step.id) ? 'invalid' : 'active';
      return { id: step.id, label: step.label, state, stepNumber: index + 1 };
    });
  }, [invalidSteps, stepIndex, visibleSteps]);

  const folderSurveys = useMemo(() => {
    const term = surveySearch.trim().toLowerCase();
    return MOCK_SURVEYS.filter((s) => {
      if (s.folder !== surveyFolder) return false;
      if (!term) return true;
      return s.name.toLowerCase().includes(term);
    });
  }, [surveyFolder, surveySearch]);

  const surveyPageCount = Math.max(1, Math.ceil(folderSurveys.length / SURVEY_PAGE_SIZE));
  const pagedSurveys = useMemo(() => {
    const start = surveyPage * SURVEY_PAGE_SIZE;
    return folderSurveys.slice(start, start + SURVEY_PAGE_SIZE);
  }, [folderSurveys, surveyPage]);

  const surveyRangeLabel = useMemo(() => {
    if (folderSurveys.length === 0) return '0-0';
    const start = surveyPage * SURVEY_PAGE_SIZE + 1;
    const end = Math.min(folderSurveys.length, (surveyPage + 1) * SURVEY_PAGE_SIZE);
    return `${start}-${end}`;
  }, [folderSurveys.length, surveyPage]);

  const currentStepMeta = visibleSteps[stepIndex] ?? WIZARD_STEPS[0];

  const filteredAgents = useMemo(() => {
    const term = agentSearch.trim().toLowerCase();
    const pool = agents.filter((a) => a.status !== 'DEACTIVATED');
    if (!term) return pool;
    return pool.filter((a) =>
      [a.name, a.email, a.phone ?? ''].join(' ').toLowerCase().includes(term),
    );
  }, [agentSearch, agents]);

  const selectedAgents = useMemo(
    () =>
      agentIds
        .map((id) => agents.find((a) => a.id === id))
        .filter((a): a is Agent => Boolean(a)),
    [agentIds, agents],
  );

  const activeLocations = useMemo(
    () => locations.filter((l) => !l.isArchived),
    [locations],
  );

  const projectLocations = useMemo(
    () => activeLocations.filter((l) => locationIds.includes(l.id)),
    [activeLocations, locationIds],
  );

  const saveDraftToStore = useCallback(
    (navigateAway = false) => {
      setBusy(true);
      void delay(400).then(() => {
        upsertProjectFromWizard({
          id: projectId,
          status: 'DRAFT',
          basic,
          surveyId,
          agentIds,
          locationIds,
          agentLocationMap,
          wizardContacts,
          auditConfig,
          qcConfig,
          wizardStep: stepIndex + 1,
        });
        persistDraft();
        setBusy(false);
        showToast({ message: 'Draft saved', variant: 'success' });
        if (navigateAway) navigate('/projects');
      });
    },
    [
      agentIds,
      agentLocationMap,
      auditConfig,
      basic,
      locationIds,
      navigate,
      persistDraft,
      projectId,
      qcConfig,
      showToast,
      stepIndex,
      surveyId,
      wizardContacts,
    ],
  );

  const createProject = useCallback(() => {
    const basicErr = validateStep('basic');
    const surveyErr = validateStep('survey');
    if (basicErr || surveyErr) {
      setStepError(basicErr ?? surveyErr);
      if (basicErr) setStepIndex(stepIndexForId('basic'));
      else if (surveyErr) setStepIndex(stepIndexForId('survey'));
      return;
    }
    setBusy(true);
    void delay(500).then(() => {
      upsertProjectFromWizard({
        id: projectId,
        status: 'ACTIVE',
        basic,
        surveyId,
        agentIds,
        locationIds,
        agentLocationMap,
        wizardContacts,
        auditConfig,
        qcConfig,
        wizardStep: visibleSteps.length,
      });
      clearWizardDraft();
      setBusy(false);
      const unassignedCount =
        basic.collectionMode === 'ASSIGNED'
          ? wizardContacts.filter((c) => !c.assignedAgentId).length
          : 0;
      showToast({
        message:
          unassignedCount > 0
            ? `Project created. ${unassignedCount} contact${unassignedCount === 1 ? '' : 's'} still need a Field Agent.`
            : 'Project created successfully',
        variant: unassignedCount > 0 ? 'info' : 'success',
      });
      navigate(`/projects/${projectId}/locations`);
    });
  }, [
    agentIds,
    agentLocationMap,
    auditConfig,
    wizardContacts,
    basic,
    locationIds,
    navigate,
    projectId,
    qcConfig,
    showToast,
    stepIndexForId,
    surveyId,
    validateStep,
    visibleSteps.length,
  ]);

  const goNext = () => {
    const err = validateStep(currentStepId);
    if (err) {
      setStepError(err);
      setInvalidSteps((prev) => new Set(prev).add(currentStepId));
      return;
    }
    setStepError(null);
    setInvalidSteps((prev) => {
      const next = new Set(prev);
      next.delete(currentStepId);
      return next;
    });
    persistDraft();
    setStepIndex((i) => Math.min(i + 1, visibleSteps.length - 1));
  };

  const goBack = () => {
    setStepError(null);
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const jumpToStep = (id: string) => {
    const index = visibleSteps.findIndex((s) => s.id === id);
    if (index >= 0 && index < stepIndex) {
      setStepError(null);
      setStepIndex(index);
    }
  };

  const toggleAgent = (id: string) => {
    setAgentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const removeLocation = (id: string) => {
    setLocationIds((ids) => ids.filter((x) => x !== id));
    setAgentLocationMap((map) => {
      const next: Record<string, string[]> = {};
      Object.entries(map).forEach(([agentId, locs]) => {
        const filtered = locs.filter((locId) => locId !== id);
        if (filtered.length > 0) next[agentId] = filtered;
      });
      return next;
    });
  };

  const agentColumns = useMemo(
    () =>
      [
        {
          accessorKey: 'name',
          header: 'Name',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 220,
          minSize: 160,
          cell: ({ row }) => (
            <div className={styles.agentCell}>
              <AgentAvatar name={row.original.name} color={row.original.color} />
              <span className={styles.agentName}>{row.original.name}</span>
            </div>
          ),
        },
        {
          accessorKey: 'email',
          header: 'Email',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 220,
          minSize: 160,
          cell: ({ row }) => (
            <span className={styles.agentEmail} title={row.original.email}>
              {row.original.email}
            </span>
          ),
        },
        {
          id: 'phone',
          accessorKey: 'phone',
          header: 'Phone',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 130,
          minSize: 110,
          maxSize: 150,
          cell: ({ row }) => (
            <span className={styles.agentPhone}>{row.original.phone ?? '—'}</span>
          ),
        },
        {
          id: 'status',
          accessorKey: 'status',
          header: 'Status',
          enableSorting: true,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 120,
          minSize: 100,
          maxSize: 140,
          cell: ({ row }) => <AgentStatusBadge status={row.original.status} />,
        },
        {
          id: 'login',
          header: 'App login',
          enableSorting: false,
          cellAlign: 'left' as const,
          headerAlign: 'left' as const,
          size: 170,
          minSize: 150,
          maxSize: 200,
          cell: ({ row }) => {
            const agent = row.original;
            if (agent.status === 'ACTIVE' && agent.inviteStatus !== 'FAILED') {
              return <span className={styles.agentLoginMuted}>—</span>;
            }
            if (agent.inviteStatus === 'FAILED') {
              return (
                <span className={styles.chipInner}>
                  <span className={styles.inviteFailed}>Invite failed</span>
                  <WuButton
                    variant="link"
                    size="sm"
                    className={styles.agentLoginAction}
                    onClick={(e) => {
                      e.stopPropagation();
                      resendInvitation(agent.id);
                      showToast({ message: 'Invitation resent', variant: 'success' });
                    }}
                  >
                    Send
                  </WuButton>
                </span>
              );
            }
            if (agent.inviteStatus === 'NOT_SENT') {
              return (
                <span className={styles.chipInner}>
                  <span className={styles.agentLoginMuted}>Invite not sent</span>
                  <WuButton
                    variant="link"
                    size="sm"
                    className={styles.agentLoginAction}
                    onClick={(e) => {
                      e.stopPropagation();
                      resendInvitation(agent.id);
                      showToast({ message: 'Invitation sent', variant: 'success' });
                    }}
                  >
                    Send
                  </WuButton>
                </span>
              );
            }
            return (
              <span className={styles.chipInner}>
                <span className={styles.agentLoginMuted}>Invite sent</span>
                <WuButton
                  variant="link"
                  size="sm"
                  className={styles.agentLoginAction}
                  onClick={(e) => {
                    e.stopPropagation();
                    resendInvitation(agent.id);
                    showToast({ message: 'Invitation resent', variant: 'success' });
                  }}
                >
                  Resend
                </WuButton>
              </span>
            );
          },
        },
      ] as IWuTableColumnDef<Agent>[],
    [showToast],
  );

  const agentSelection: IWuTableRowSelection<Agent> = {
    isEnabled: true,
    selectedRows: filteredAgents.filter((a) => agentIds.includes(a.id)),
    onRowSelect: (rows) => {
      const picked = typeof rows === 'function' ? rows(filteredAgents) : rows;
      setAgentIds(picked.map((a) => a.id));
    },
    rowUniqueKey: 'id',
  };

  const renderAutonomyCard = (value: QcAutonomy, title: string, desc: string) => (
    <WuCard
      rounded
      role="radio"
      tabIndex={0}
      aria-checked={qcConfig.autonomy === value}
      className={`${styles.choiceCard} ${styles.choiceCardWrap} ${qcConfig.autonomy === value ? styles.choiceCardSelected : ''}`}
      onClick={() => setQcConfig((c) => ({ ...c, autonomy: value }))}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setQcConfig((c) => ({ ...c, autonomy: value }));
        }
      }}
    >
      <span
        className={`${styles.choiceRadio} ${qcConfig.autonomy === value ? styles.choiceRadioSelected : ''}`}
        aria-hidden
      />
      <span className={styles.choiceText}>
        <WuText size="sm" as="span" className={styles.optionTitle}>
          {title}
        </WuText>
        <WuSubtext size="sm" as="span" className={styles.optionDesc}>
          {desc}
        </WuSubtext>
      </span>
    </WuCard>
  );

  const renderCaptureRadios = (
    groupName: string,
    value: AuditCapturePoint,
    onChange: (point: AuditCapturePoint) => void,
    disabled = false,
  ) => (
    <WuFormGroup
      Label={<WuLabel>Capture points</WuLabel>}
      Input={
        <WuRadioGroup
          id={groupName}
          orientation="vertical"
          disabled={disabled}
          options={CAPTURE_POINT_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
          value={value}
          onChange={(next) => onChange(next as AuditCapturePoint)}
        />
      }
    />
  );

  const reviewEdit = (stepId: WizardStepId) => (
    <WuButton
      iconOnly
      size="sm"
      variant="link"
      aria-label={`Edit ${stepId}`}
      title="Edit"
      onClick={() => jumpToStep(stepId)}
      Icon={<span className="wm-edit" aria-hidden />}
    />
  );

  const renderReviewCard = (title: string, stepId: WizardStepId, children: ReactNode) => (
    <WuCard rounded className={styles.reviewCard}>
      <WuCardHeader className={styles.reviewCardHead}>
        <WuSubtext size="sm" as="span" className={styles.reviewCardTitle}>
          {title}
        </WuSubtext>
        {reviewEdit(stepId)}
      </WuCardHeader>
      {children}
    </WuCard>
  );

  const renderReviewRow = (label: string, value: ReactNode) => (
    <div className={styles.reviewRow}>
      <WuSubtext size="sm" as="span">
        {label}
      </WuSubtext>
      <WuText size="sm" as="span" className={styles.reviewRowValue}>
        {value}
      </WuText>
    </div>
  );

  const renderReviewLine = (text: ReactNode, key?: string) => (
    <WuText key={key} size="sm" as="p" className={styles.reviewLine}>
      {text}
    </WuText>
  );

  const renderInfoButton = (label: string, content: string) => (
    <WuTooltip Content={content} position={{ side: 'top' }}>
      <WuButton
        iconOnly
        size="sm"
        variant="link"
        aria-label={label}
        Icon={<span className="wm-info" aria-hidden />}
      />
    </WuTooltip>
  );

  const renderChoiceBody = (
    selected: boolean,
    title: string,
    description: string,
    comingSoon?: boolean,
  ) => (
    <>
      <span
        className={`${styles.choiceRadio} ${selected ? styles.choiceRadioSelected : ''}`}
        aria-hidden
      />
      <span className={styles.choiceText}>
        <span className={styles.choiceTitleRow}>
          <WuText size="sm" as="span" className={styles.choiceTitle}>
            {title}
          </WuText>
          {comingSoon ? (
            <WuChip size="sm" shape="rounded" variant="secondary">
              Coming soon
            </WuChip>
          ) : null}
        </span>
        <WuSubtext size="sm" as="span" className={styles.choiceDescription}>
          {description}
        </WuSubtext>
      </span>
    </>
  );

  const renderSectionHeader = (title: string, hint?: string) => (
    <div className={styles.sectionHeader}>
      <WuHeading size="sm">{title}</WuHeading>
      {hint ? (
        <WuSubtext size="sm" as="p">
          {hint}
        </WuSubtext>
      ) : null}
    </div>
  );

  const renderStepContent = () => {
    switch (currentStepId) {
      case 'basic': {
        const startDateValue = parseWizardDate(basic.startDate);
        const endDateValue = parseWizardDate(basic.endDate);
        const nameInvalid = stepError === 'Project name is required.';
        return (
          <WuCard rounded className={`${styles.formCard} ${styles.formCardCompact}`}>
            <div className={styles.fieldStack}>
              <WuFormGroup
                Label={
                  <WuLabel>
                    Project name
                    <span className={styles.requiredMark} aria-hidden>
                      *
                    </span>
                  </WuLabel>
                }
                Error={nameInvalid ? stepError : undefined}
                Input={
                  <WuInput
                    variant="outlined"
                    placeholder="e.g. Urban Customer Satisfaction Q1"
                    value={basic.name}
                    invalid={nameInvalid}
                    onChange={(e) => {
                      setBasic((b) => ({ ...b, name: e.target.value }));
                      if (nameInvalid) setStepError(null);
                    }}
                  />
                }
              />

              <WuFormGroup
                Label={<WuLabel>Description</WuLabel>}
                Input={
                  <WuTextarea
                    variant="outlined"
                    placeholder="Briefly describe goals and scope…"
                    rows={3}
                    value={basic.description}
                    onChange={(e) => setBasic((b) => ({ ...b, description: e.target.value }))}
                  />
                }
              />

              <div className={styles.dateGrid}>
                <WuFormGroup
                  Label={<WuLabel>Start date</WuLabel>}
                  Input={
                    <WuDatePicker
                      variant="outlined"
                      placeholder="Select start date"
                      value={startDateValue}
                      maxDate={endDateValue}
                      onChange={(date) =>
                        setBasic((b) => ({ ...b, startDate: formatWizardDate(date) }))
                      }
                      onReset={() => setBasic((b) => ({ ...b, startDate: null }))}
                    />
                  }
                />
                <WuFormGroup
                  Label={<WuLabel>End date</WuLabel>}
                  Input={
                    <WuDatePicker
                      variant="outlined"
                      placeholder="Select end date"
                      value={endDateValue}
                      minDate={startDateValue}
                      onChange={(date) =>
                        setBasic((b) => ({ ...b, endDate: formatWizardDate(date) }))
                      }
                      onReset={() => setBasic((b) => ({ ...b, endDate: null }))}
                    />
                  }
                />
              </div>

              <WuFormGroup
                Label={
                  <span className={styles.labelWithInfo}>
                    <WuLabel>Study type</WuLabel>
                    {renderInfoButton('About study type', STUDY_TYPE_INFO)}
                  </span>
                }
                Input={
                  <div className={styles.choiceGrid} role="radiogroup" aria-label="Study type">
                    {STUDY_TYPE_OPTIONS.map((opt) => {
                      const selected = basic.studyType === opt.value;
                      return (
                        <WuCard
                          key={opt.value}
                          rounded
                          role="radio"
                          tabIndex={0}
                          aria-checked={selected}
                          className={`${styles.choiceCard} ${selected ? styles.choiceCardSelected : ''}`}
                          onClick={() => setBasic((b) => ({ ...b, studyType: opt.value }))}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              setBasic((b) => ({ ...b, studyType: opt.value }));
                            }
                          }}
                        >
                          {renderChoiceBody(selected, opt.title, opt.description)}
                        </WuCard>
                      );
                    })}
                  </div>
                }
              />

              <WuFormGroup
                Label={
                  <span className={styles.labelWithInfo}>
                    <WuLabel>Collection mode</WuLabel>
                    {renderInfoButton('About collection mode', COLLECTION_MODE_INFO)}
                  </span>
                }
                Input={
                  <div
                    className={styles.choiceGrid}
                    role="radiogroup"
                    aria-label="Collection mode"
                  >
                    {COLLECTION_MODE_OPTIONS.map((opt) => {
                      const selected = basic.collectionMode === opt.value;
                      return (
                        <WuCard
                          key={opt.value}
                          rounded
                          role="radio"
                          tabIndex={0}
                          aria-checked={selected}
                          className={`${styles.choiceCard} ${selected ? styles.choiceCardSelected : ''}`}
                          onClick={() => applyCollectionMode(opt.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              applyCollectionMode(opt.value);
                            }
                          }}
                        >
                          {renderChoiceBody(selected, opt.title, opt.description)}
                        </WuCard>
                      );
                    })}
                  </div>
                }
              />

              <div className={styles.fieldBlock}>
                <WuFormGroup
                  Label={
                    <span className={styles.labelWithInfo}>
                      <WuLabel>
                        Response target
                        <span className={styles.optionalMark}>(optional)</span>
                      </WuLabel>
                      {renderInfoButton('About response target', RESPONSES_INFO)}
                    </span>
                  }
                  Input={
                    <div
                      className={styles.choiceGrid3}
                      role="radiogroup"
                      aria-label="Response target"
                    >
                      {RESPONSE_MODE_OPTIONS.map((opt) => {
                        const selected = basic.responseMode === opt.value;
                        const disabled = Boolean(opt.comingSoon);
                        return (
                          <WuCard
                            key={opt.value}
                            rounded
                            role="radio"
                            tabIndex={disabled ? -1 : 0}
                            aria-checked={selected}
                            aria-disabled={disabled || undefined}
                            className={`${styles.choiceCard} ${selected ? styles.choiceCardSelected : ''} ${disabled ? styles.choiceCardDisabled : ''}`}
                            onClick={() => {
                              if (disabled) return;
                              setBasic((b) => ({
                                ...b,
                                responseMode: opt.value,
                                responseTarget: opt.value === 'OPEN' ? b.responseTarget : null,
                              }));
                            }}
                            onKeyDown={(event) => {
                              if (disabled) return;
                              if (event.key === 'Enter' || event.key === ' ') {
                                event.preventDefault();
                                setBasic((b) => ({
                                  ...b,
                                  responseMode: opt.value,
                                  responseTarget: opt.value === 'OPEN' ? b.responseTarget : null,
                                }));
                              }
                            }}
                          >
                            {renderChoiceBody(selected, opt.title, opt.description, opt.comingSoon)}
                          </WuCard>
                        );
                      })}
                    </div>
                  }
                />
                {basic.responseMode === 'OPEN' ? (
                  <div className={styles.responseTargetField}>
                    <WuFormGroup
                      Label={<WuLabel>Target count</WuLabel>}
                      Input={
                        <WuInput
                          variant="outlined"
                          type="number"
                          min={1}
                          placeholder="e.g. 500"
                          value={basic.responseTarget == null ? '' : String(basic.responseTarget)}
                          onChange={(e) => {
                            const raw = e.target.value.trim();
                            if (!raw) {
                              setBasic((b) => ({ ...b, responseTarget: null }));
                              return;
                            }
                            const next = Number(raw);
                            setBasic((b) => ({
                              ...b,
                              responseTarget:
                                Number.isFinite(next) && next > 0 ? Math.floor(next) : null,
                            }));
                          }}
                        />
                      }
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </WuCard>
        );
      }

      case 'survey':
        return (
          <div className={styles.surveyShell}>
            <div className={styles.surveyLayout}>
              <aside className={styles.folderList} aria-label="Survey folders">
                {SURVEY_FOLDERS.map((folder) => (
                  <WuButton
                    key={folder.id}
                    variant={surveyFolder === folder.id ? 'secondary' : 'link'}
                    selected={surveyFolder === folder.id}
                    className={styles.folderBtn}
                    Icon={<span className={`wm-folder ${styles.folderIcon}`} aria-hidden />}
                    onClick={() => setSurveyFolder(folder.id)}
                  >
                    <span className={styles.folderLabel}>{folder.label}</span>
                  </WuButton>
                ))}
              </aside>
              <div className={styles.surveyPane}>
                <div className={styles.surveyToolbar}>
                  <div className={styles.surveySearch}>
                    <WuInput
                      variant="outlined"
                      placeholder="Search"
                      value={surveySearch}
                      onChange={(e) => setSurveySearch(e.target.value)}
                    />
                  </div>
                  <div className={styles.surveyToolbarMeta}>
                    <WuSubtext size="sm" as="span" className={styles.surveyCount}>
                      {folderSurveys.length} survey{folderSurveys.length === 1 ? '' : 's'}
                    </WuSubtext>
                    <div className={styles.surveyPager}>
                      <WuButton
                        iconOnly
                        size="sm"
                        variant="outlined"
                        aria-label="Previous page"
                        disabled={surveyPage <= 0}
                        onClick={() => setSurveyPage((p) => Math.max(0, p - 1))}
                        Icon={<span className="wm-chevron-left" aria-hidden />}
                      />
                      <WuText size="sm" as="span" className={styles.pagerRange}>
                        {surveyRangeLabel}
                      </WuText>
                      <WuButton
                        iconOnly
                        size="sm"
                        variant="outlined"
                        aria-label="Next page"
                        disabled={surveyPage >= surveyPageCount - 1}
                        onClick={() =>
                          setSurveyPage((p) => Math.min(surveyPageCount - 1, p + 1))
                        }
                        Icon={<span className="wm-chevron-right" aria-hidden />}
                      />
                    </div>
                  </div>
                </div>
                <div className={styles.surveyTableWrap}>
                  <div className={`${styles.surveyRow} ${styles.surveyRowHeader}`} aria-hidden>
                    <span />
                    <WuText size="sm" as="span" className={styles.surveyHeaderCell}>
                      Survey
                    </WuText>
                    <WuText size="sm" as="span" className={styles.surveyHeaderCell}>
                      Status
                    </WuText>
                    <WuText size="sm" as="span" className={styles.surveyHeaderCell}>
                      Created on
                    </WuText>
                    <WuText size="sm" as="span" className={styles.surveyHeaderCell}>
                      Completed responses
                    </WuText>
                  </div>
                  {pagedSurveys.length === 0 ? (
                    <WuSubtext size="md" as="div" className={styles.surveyEmpty}>
                      No surveys in this folder.
                    </WuSubtext>
                  ) : (
                    pagedSurveys.map((survey) => {
                      const isDraft = survey.status === 'Draft';
                      const selected = surveyId === survey.id;
                      const chip = surveyStatusChip(survey.status);
                      return (
                        <div
                          key={survey.id}
                          className={`${styles.surveyRow} ${selected ? styles.surveyRowSelected : ''} ${isDraft ? styles.surveyRowDisabled : ''}`}
                          onClick={() => {
                            if (!isDraft) setSurveyId(survey.id);
                          }}
                        >
                          <input
                            type="radio"
                            name="wizard-survey"
                            className={styles.surveyRowRadio}
                            aria-label={`Select ${survey.name}`}
                            checked={selected}
                            disabled={isDraft}
                            onChange={() => {
                              if (!isDraft) setSurveyId(survey.id);
                            }}
                            onClick={(event) => event.stopPropagation()}
                          />
                          <WuTooltip Content={survey.name} position={{ side: 'top' }}>
                            <WuText size="sm" as="span" className={styles.surveyName}>
                              {survey.name}
                            </WuText>
                          </WuTooltip>
                          <span>
                            <WuChip size="sm" color={chip.color} variant={chip.variant}>
                              {surveyStatusLabel(survey.status)}
                            </WuChip>
                          </span>
                          <WuSubtext size="sm" as="span">
                            {survey.createdOn}
                          </WuSubtext>
                          <WuSubtext size="sm" as="span">
                            {survey.completedResponses.toLocaleString()}
                          </WuSubtext>
                        </div>
                      );
                    })
                  )}
                </div>
                {selectedSurvey ? (
                  <WuText size="sm" as="div" className={styles.surveySelected}>
                    Selected: <strong>{selectedSurvey.name}</strong>
                    <span aria-hidden> · </span>
                    {selectedSurvey.questionCount} question
                    {selectedSurvey.questionCount === 1 ? '' : 's'}
                  </WuText>
                ) : (
                  <WuSubtext size="sm" as="div" className={styles.surveySelectedMuted}>
                    Choose a survey to link it to this project.
                  </WuSubtext>
                )}
              </div>
            </div>
          </div>
        );

      case 'audit': {
        const auditDisabled = !auditConfig.enabled;
        const picturePoint = auditConfig.pictureCapturePoint ?? auditConfig.capturePoint;
        const locationPoint = auditConfig.locationCapturePoint ?? auditConfig.capturePoint;
        const audioOptions = AUDIO_START_OPTIONS.map((o) => ({ value: o.value, label: o.label }));
        const audioValue =
          audioOptions.find(
            (o) => o.value === (auditConfig.audioStartQuestionId ?? 'start'),
          ) ?? audioOptions[0];
        return (
          <WuCard rounded className={styles.formCard}>
            <WuCard
              rounded
              className={`${styles.masterCard} ${auditConfig.enabled ? styles.masterCardOn : ''}`}
            >
              <div>
                <WuText size="md" as="div" className={styles.sectionTitle}>
                  Audit Mode
                </WuText>
                <WuSubtext size="sm" as="p" className={styles.masterDesc}>
                  Turn on field auditing for this project and its linked survey.
                  {selectedSurvey
                    ? ` ${selectedSurvey.name} - ${selectedSurvey.questionCount} question${
                        selectedSurvey.questionCount === 1 ? '' : 's'
                      }`
                    : ''}
                </WuSubtext>
              </div>
              <WuToggle
                checked={auditConfig.enabled}
                onChange={(checked) => setAuditConfig((a) => ({ ...a, enabled: checked }))}
              />
            </WuCard>

            <div className={styles.auditGrid}>
              <WuCard
                rounded
                className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}
              >
                <div className={styles.auditCardHeader}>
                  <WuText size="md" as="div" className={styles.sectionTitle}>
                    Record Audio
                  </WuText>
                  <WuToggle
                    checked={auditConfig.recordAudio}
                    disabled={auditDisabled}
                    onChange={(checked) => setAuditConfig((a) => ({ ...a, recordAudio: checked }))}
                  />
                </div>
                <div
                  className={`${styles.auditFields}${
                    auditDisabled || !auditConfig.recordAudio ? ` ${styles.auditSubDisabled}` : ''
                  }`}
                >
                  <WuFormGroup
                    Label={<WuLabel>Start question</WuLabel>}
                    Input={
                      <WuSelect
                        data={audioOptions}
                        accessorKey={{ value: 'value', label: 'label' }}
                        value={audioValue}
                        variant="outlined"
                        disabled={auditDisabled || !auditConfig.recordAudio}
                        onSelect={(option) => {
                          if (
                            option &&
                            !Array.isArray(option) &&
                            typeof option === 'object' &&
                            'value' in option
                          ) {
                            setAuditConfig((a) => ({
                              ...a,
                              audioStartQuestionId: (option as SelectOption).value,
                            }));
                          }
                        }}
                      />
                    }
                  />
                  <WuFormGroup
                    Label={<WuLabel>Duration</WuLabel>}
                    Input={
                      <WuInput
                        variant="outlined"
                        disabled={auditDisabled || !auditConfig.recordAudio}
                        value={formatDuration(auditConfig.audioDurationSeconds)}
                        onChange={(e) =>
                          setAuditConfig((a) => ({
                            ...a,
                            audioDurationSeconds: parseDuration(e.target.value),
                          }))
                        }
                      />
                    }
                  />
                  <WuSubtext size="sm" as="p" className={styles.previewLine}>
                    Records audio for the full duration of the interview window.
                  </WuSubtext>
                </div>
              </WuCard>

              <WuCard
                rounded
                className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}
              >
                <div className={styles.auditCardHeader}>
                  <WuText size="md" as="div" className={styles.sectionTitle}>
                    Capture Picture
                  </WuText>
                  <WuToggle
                    checked={auditConfig.capturePicture}
                    disabled={auditDisabled}
                    onChange={(checked) =>
                      setAuditConfig((a) => ({ ...a, capturePicture: checked }))
                    }
                  />
                </div>
                <div
                  className={`${styles.auditFields}${
                    auditDisabled || !auditConfig.capturePicture
                      ? ` ${styles.auditSubDisabled}`
                      : ''
                  }`}
                >
                  {renderCaptureRadios(
                    'audit-picture',
                    picturePoint,
                    (point) =>
                      setAuditConfig((a) => ({
                        ...a,
                        pictureCapturePoint: point,
                        capturePoint: point,
                      })),
                    auditDisabled || !auditConfig.capturePicture,
                  )}
                  <WuSubtext size="sm" as="p" className={styles.previewLine}>
                    Preview: {capturePreviewCount(picturePoint)} photo
                    {capturePreviewCount(picturePoint) === 1 ? '' : 's'} per interview
                  </WuSubtext>
                </div>
              </WuCard>

              <WuCard
                rounded
                className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}
              >
                <div className={styles.auditCardHeader}>
                  <WuText size="md" as="div" className={styles.sectionTitle}>
                    Capture Location
                  </WuText>
                  <WuToggle
                    checked={auditConfig.captureLocation}
                    disabled={auditDisabled}
                    onChange={(checked) =>
                      setAuditConfig((a) => ({ ...a, captureLocation: checked }))
                    }
                  />
                </div>
                <div
                  className={`${styles.auditFields}${
                    auditDisabled || !auditConfig.captureLocation
                      ? ` ${styles.auditSubDisabled}`
                      : ''
                  }`}
                >
                  {renderCaptureRadios(
                    'audit-location',
                    locationPoint,
                    (point) => setAuditConfig((a) => ({ ...a, locationCapturePoint: point })),
                    auditDisabled || !auditConfig.captureLocation,
                  )}
                  <WuSubtext size="sm" as="p" className={styles.previewLine}>
                    Preview: {capturePreviewCount(locationPoint)} GPS point
                    {capturePreviewCount(locationPoint) === 1 ? '' : 's'} per interview
                  </WuSubtext>
                </div>
              </WuCard>
            </div>
            <WuSubtext size="sm" as="p" className={styles.footerNote}>
              Audio, photos and location are stored in QuestionPro with the response. Field Ranger
              keeps only these settings and sends them to the app when an agent syncs.
            </WuSubtext>
          </WuCard>
        );
      }

      case 'agents':
        return (
          <WuCard rounded className={styles.formCard}>
            <div className={styles.agentsToolbar}>
              <div className={styles.agentsSearch}>
                <WuInput
                  variant="outlined"
                  placeholder="Search by name, email, or phone..."
                  value={agentSearch}
                  onChange={(e) => setAgentSearch(e.target.value)}
                  Icon={<span className="wm-search" aria-hidden />}
                  iconPosition="left"
                />
              </div>
              <WuButton
                variant="primary"
                className={styles.agentsAddBtn}
                Icon={<span className="wm-add" aria-hidden />}
                onClick={() => setAddAgentOpen(true)}
              >
                Add
              </WuButton>
            </div>
            {filteredAgents.length === 0 ? (
              <EmptyState
                title={
                  agentSearch.trim()
                    ? 'No team members match these filters.'
                    : 'No one on your Field Team yet'
                }
                description={
                  agentSearch.trim()
                    ? undefined
                    : 'Add field agents to assign to this project.'
                }
                action={
                  agentSearch.trim() ? undefined : (
                    <WuButton
                      variant="primary"
                      Icon={<span className="wm-add" aria-hidden />}
                      onClick={() => setAddAgentOpen(true)}
                    >
                      Add
                    </WuButton>
                  )
                }
              />
            ) : (
              <div className={styles.agentsTableWrap}>
                <WuTable
                  data={filteredAgents as unknown[]}
                  columns={agentColumns as unknown as IWuTableColumnDef<unknown>[]}
                  variant="unstyled"
                  size="default"
                  tableLayout="fixed"
                  sort={{ enabled: true }}
                  rowSelection={agentSelection as unknown as IWuTableRowSelection<unknown>}
                  isLoading={false}
                />
              </div>
            )}
            <div className={styles.agentMeta}>
              <span className={styles.agentMetaText}>
                {filteredAgents.length} agent{filteredAgents.length === 1 ? '' : 's'} found ·{' '}
                {agentIds.length} selected
              </span>
              {selectedAgents.length > 0 ? (
                <div className={styles.chips}>
                  {selectedAgents.map((agent) => (
                    <WuChip
                      key={agent.id}
                      variant="secondary"
                      size="md"
                      onClose={() => toggleAgent(agent.id)}
                    >
                      <span className={styles.chipInner}>
                        <AgentAvatar name={agent.name} color={agent.color} />
                        {agent.name}
                      </span>
                    </WuChip>
                  ))}
                </div>
              ) : null}
            </div>
          </WuCard>
        );

      case 'locations':
        return (
          <WuCard rounded className={styles.formCard}>
            <WuSubtext size="md" as="p" className={styles.locIntro}>
              Optional. Add where this project&apos;s interviews happen. You can change this later in
              the project&apos;s Settings.
            </WuSubtext>
            <WuCard rounded className={styles.locCard}>
              <WuText size="md" as="div" className={styles.sectionTitle}>
                Interview locations
              </WuText>
              <WuSubtext size="sm" as="p" className={styles.locCardDesc}>
                Where this project&apos;s interviews are meant to happen. AI Quality Control can flag
                interviews whose phone GPS is outside them.
              </WuSubtext>
              {projectLocations.length === 0 ? (
                <div className={styles.locEmpty}>
                  <WuSubtext size="md" as="span">
                    No locations added yet. Add the places this project&apos;s interviews happen at.
                  </WuSubtext>
                  <WuButton variant="outlined" onClick={() => setAddLocationOpen(true)}>
                    + Add location
                  </WuButton>
                </div>
              ) : (
                <div className={styles.locRow}>
                  <div className={`${styles.chips} ${styles.locSelectGrow}`}>
                    {projectLocations.map((loc) => (
                      <WuChip
                        key={loc.id}
                        variant="secondary"
                        onClose={() => removeLocation(loc.id)}
                      >
                        {loc.name} ({formatRadiusLabel(loc.radiusKm)})
                      </WuChip>
                    ))}
                  </div>
                  <WuButton variant="outlined" onClick={() => setAddLocationOpen(true)}>
                    + Add location
                  </WuButton>
                </div>
              )}
            </WuCard>
          </WuCard>
        );

      case 'contacts':
        return (
          <WuCard rounded className={styles.formCard}>
            <WizardContactsStep
              collectionMode={basic.collectionMode}
              contacts={wizardContacts}
              selectedAgents={selectedAgents}
              onChange={setWizardContacts}
            />
          </WuCard>
        );

      case 'qc':
        return (
          <WuCard rounded className={styles.formCard}>
            <WuCard
              rounded
              className={`${styles.masterCard} ${qcConfig.enabled ? styles.masterCardOn : ''}`}
            >
              <div>
                <WuHeading size="sm">AI quality control</WuHeading>
                <WuSubtext size="sm" as="p" className={styles.masterDesc}>
                  An AI agent checks every response as it syncs, calls the respondent back when
                  something looks off, and approves or rejects it. Only responses collected while
                  this is on are checked.
                </WuSubtext>
              </div>
              <WuToggle
                checked={qcConfig.enabled}
                onChange={(checked) => setQcConfig((c) => ({ ...c, enabled: checked }))}
              />
            </WuCard>
            {qcConfig.enabled ? (
              <>
                {renderSectionHeader('Autonomy', 'How much the agent may decide without you.')}
                <div className={styles.radioGrid3} role="radiogroup" aria-label="Autonomy">
                  {renderAutonomyCard(
                    'SHADOW',
                    'Shadow',
                    'The agent checks and calls, but changes nothing. Every verdict waits for you.',
                  )}
                  {renderAutonomyCard(
                    'ASSIST',
                    'Assist',
                    'The agent approves on its own when it is confident. Rejections and re-verifies always wait for you.',
                  )}
                  {renderAutonomyCard(
                    'AUTOPILOT',
                    'Autopilot',
                    'The agent approves and rejects on its own when it is confident, and asks you when it is not.',
                  )}
                </div>
                <WuText size="md" as="p" className={styles.sliderLabel}>
                  Ask me when the agent is less than <strong>{qcConfig.escalationThreshold}%</strong>{' '}
                  sure
                </WuText>
                <WuSlider
                  min={50}
                  max={95}
                  value={qcConfig.escalationThreshold}
                  onValueChange={(value) => {
                    if (typeof value === 'number') {
                      setQcConfig((c) => ({ ...c, escalationThreshold: value }));
                    }
                  }}
                />
                <div className={styles.sliderEnds}>
                  <WuSubtext size="sm" as="span">
                    50% · asks rarely
                  </WuSubtext>
                  <WuSubtext size="sm" as="span">
                    95% · asks often
                  </WuSubtext>
                </div>
                {renderSectionHeader(
                  'Checks',
                  'What gets a response flagged. Screening rules can be added later under Quality Control → AI Quality Control.',
                )}
                <div className={styles.radioGrid3}>
                  <WuCard rounded className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <WuText size="sm" as="span" className={styles.optionTitle}>
                        Speeding
                      </WuText>
                      <WuToggle
                        checked={qcConfig.speedingEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, speedingEnabled: checked }))
                        }
                      />
                    </div>
                    <WuSubtext size="sm" as="p" className={styles.optionDesc}>
                      Flag interviews finished in under 40% of the usual time.
                    </WuSubtext>
                  </WuCard>
                  <WuCard rounded className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <WuText size="sm" as="span" className={styles.optionTitle}>
                        AI answer review
                      </WuText>
                      <WuToggle
                        checked={qcConfig.aiAnswerReviewEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, aiAnswerReviewEnabled: checked }))
                        }
                      />
                    </div>
                    <WuSubtext size="sm" as="p" className={styles.optionDesc}>
                      The AI reads every answer for straightlined grids, junk text and contradictions.
                    </WuSubtext>
                  </WuCard>
                  <WuCard rounded className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <WuText size="sm" as="span" className={styles.optionTitle}>
                        QuestionPro&apos;s quality signals
                      </WuText>
                      <WuToggle
                        checked={qcConfig.questionproSignalsEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, questionproSignalsEnabled: checked }))
                        }
                      />
                    </div>
                    <WuSubtext size="sm" as="p" className={styles.optionDesc}>
                      Flag responses QuestionPro marks as duplicates or low quality.
                    </WuSubtext>
                  </WuCard>
                </div>
                <WuFormGroup
                  Label={
                    <WuLabel>Also spot-check unflagged responses (%) (optional)</WuLabel>
                  }
                  Input={
                    <WuInput
                      type="number"
                      variant="outlined"
                      min={0}
                      max={100}
                      value={String(qcConfig.spotCheckPercent)}
                      onChange={(e) =>
                        setQcConfig((c) => ({
                          ...c,
                          spotCheckPercent: Number(e.target.value) || 0,
                        }))
                      }
                    />
                  }
                />
                {renderSectionHeader(
                  'Call-back',
                  'The agent phones the respondent of a flagged response to confirm the interview happened.',
                )}
                <WuCard rounded className={styles.callbackCard}>
                  <div className={styles.checkHeader}>
                    <WuText size="sm" as="span" className={styles.optionTitle}>
                      Call respondents back when a response is flagged
                    </WuText>
                    <WuToggle
                      checked={qcConfig.callbackEnabled}
                      onChange={(checked) =>
                        setQcConfig((c) => ({ ...c, callbackEnabled: checked }))
                      }
                    />
                  </div>
                  <WuFormGroup
                    Label={
                      <WuLabel>Agency name the agent introduces itself with (optional)</WuLabel>
                    }
                    Input={
                      <WuInput
                        variant="outlined"
                        placeholder="e.g. Acme Research"
                        value={qcConfig.agencyName}
                        disabled={!qcConfig.callbackEnabled}
                        onChange={(e) =>
                          setQcConfig((c) => ({ ...c, agencyName: e.target.value }))
                        }
                      />
                    }
                  />
                </WuCard>
              </>
            ) : null}
          </WuCard>
        );

      case 'review': {
        const collectionLabel =
          basic.collectionMode === 'OPEN' ? 'Open / Intercept' : 'Assigned contacts';
        const auditLines = auditReviewLines(auditConfig);
        const locationSummary =
          projectLocations.length > 0
            ? projectLocations.map((l) => l.name).join(', ')
            : '—';
        const readyChip = (
          <WuChip size="sm" color="success" variant="primary">
            ✓ Ready
          </WuChip>
        );
        const attentionChip = (
          <WuChip size="sm" color="warning" variant="primary">
            Needs attention
          </WuChip>
        );
        return (
          <div className={styles.gridReview}>
            <div className={styles.reviewStack}>
              {renderReviewCard(
                'BASIC DETAILS',
                'basic',
                <>
                  {renderReviewRow('Project Name', basic.name || '—')}
                  {renderReviewRow('Collection Mode', collectionLabel)}
                  {renderReviewRow(
                    'Study Type',
                    basic.studyType === 'LONGITUDINAL' ? 'Longitudinal / Case-Based' : 'Single survey',
                  )}
                  {renderReviewRow(
                    'Response target',
                    basic.responseMode === 'NONE'
                      ? 'None'
                      : basic.responseMode === 'QUOTA'
                        ? 'Quotas (coming soon)'
                        : basic.responseTarget != null
                          ? `Open · ${basic.responseTarget.toLocaleString()}`
                          : 'Open · no target set',
                  )}
                </>,
              )}
              {renderReviewCard(
                'DESCRIPTION',
                'basic',
                renderReviewLine(basic.description.trim() || '—'),
              )}
              {renderReviewCard(
                'SURVEY',
                'survey',
                <>
                  {renderReviewRow('Survey Name', selectedSurvey?.name ?? '—')}
                  {renderReviewRow(
                    'Questions',
                    selectedSurvey ? String(selectedSurvey.questionCount) : '—',
                  )}
                  {renderReviewRow(
                    'Estimated Time',
                    selectedSurvey ? `${selectedSurvey.estimatedMinutes} min` : '—',
                  )}
                </>,
              )}
              {renderReviewCard(
                'AUDIT MODE',
                'audit',
                <>{auditLines.map((line) => renderReviewLine(line, line))}</>,
              )}
              {renderReviewCard('LOCATIONS', 'locations', renderReviewLine(locationSummary))}
              {basic.collectionMode === 'ASSIGNED'
                ? renderReviewCard(
                    'CONTACTS',
                    'contacts',
                    renderReviewLine(
                      wizardContacts.length > 0
                        ? `${wizardContacts.length} contact${wizardContacts.length === 1 ? '' : 's'}`
                        : 'None added',
                    ),
                  )
                : null}
              {renderReviewCard(
                'AI QUALITY CONTROL',
                'qc',
                <>
                  {renderReviewLine(
                    qcConfig.enabled
                      ? autonomyReviewLine(qcConfig.autonomy, qcConfig.escalationThreshold)
                      : 'AI QC is off',
                  )}
                  {qcConfig.enabled ? (
                    <>
                      {renderReviewLine(qcChecksLine(qcConfig))}
                      {qcConfig.callbackEnabled
                        ? renderReviewLine('Calls respondents back when a response is flagged')
                        : null}
                    </>
                  ) : null}
                </>,
              )}
              {renderReviewCard(
                'SPOT-CHECK %',
                'qc',
                renderReviewLine(`${qcConfig.spotCheckPercent}%`),
              )}
              {renderReviewCard(
                'AGENCY NAME',
                'qc',
                renderReviewLine(qcConfig.agencyName.trim() || '—'),
              )}
              {renderReviewCard(
                'AGENTS',
                'agents',
                <>
                  <WuText size="sm" as="p" className={styles.reviewLine}>
                    <strong>{agentIds.length} selected</strong>
                  </WuText>
                  {selectedAgents.length > 0 ? (
                    <div className={styles.agentList}>
                      {selectedAgents.map((a) => (
                        <div key={a.id} className={styles.agentCell}>
                          <AgentAvatar name={a.name} color={a.color} />
                          <WuText size="sm" as="span">
                            {a.name}
                          </WuText>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>,
              )}
            </div>
            <div className={styles.reviewSidebar}>
              <WuCard rounded className={styles.sidebarCard}>
                <WuHeading size="sm" className={styles.sidebarTitle}>
                  SUMMARY
                </WuHeading>
                {renderReviewRow('Field Team', agentIds.length)}
              </WuCard>
              <WuCard rounded className={styles.sidebarCard}>
                <WuHeading size="sm" className={styles.sidebarTitle}>
                  CHECKLIST
                </WuHeading>
                <div className={styles.checkListRow}>
                  <WuText size="sm" as="span">
                    Survey selected
                  </WuText>
                  {surveyId ? readyChip : attentionChip}
                </div>
                <div className={styles.checkListRow}>
                  <WuText size="sm" as="span">
                    Field Team
                  </WuText>
                  {agentIds.length > 0 ? readyChip : attentionChip}
                </div>
              </WuCard>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const canContinue = !busy && stepValid;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.headerBlock}>
          <nav className={styles.breadcrumb} aria-label="Breadcrumb">
            <WuButton variant="link" onClick={() => navigate('/projects')}>
              Projects
            </WuButton>
            <WuSubtext size="sm" as="span" aria-hidden>
              /
            </WuSubtext>
            <WuSubtext size="sm" as="span">
              New Project
            </WuSubtext>
          </nav>
          <div className={styles.stepperWrap}>
            <Stepper
              steps={stepperSteps}
              onStepClick={(id) => jumpToStep(id as WizardStepId)}
            />
          </div>
        </div>
      </header>

      <div ref={scrollRef} className={styles.scrollBody}>
        <div className={styles.wizardBody}>
          <div className={styles.stepIntro}>
            <WuHeading size="xl" className={styles.pageTitle}>
              {currentStepMeta.label}
            </WuHeading>
            <WuSubtext size="md" className={styles.pageSubtitle}>
              {currentStepMeta.subtitle}
            </WuSubtext>
          </div>
          <div className={styles.formColumn}>
            {renderStepContent()}
            {stepError ? (
              <WuAlert variant="danger" role="alert" className={styles.error}>
                {stepError}
              </WuAlert>
            ) : null}
          </div>
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          {!isReview ? (
            <WuButton variant="link" disabled={busy} onClick={() => saveDraftToStore(true)}>
              Save as Draft
            </WuButton>
          ) : (
            <span />
          )}
          <div className={styles.footerRight}>
            <WuButton
              variant="outlined"
              disabled={busy}
              onClick={() => {
                if (stepIndex === 0) navigate('/projects');
                else goBack();
              }}
            >
              {stepIndex === 0 ? 'Cancel' : 'Back'}
            </WuButton>
            {isReview ? (
              <WuButton variant="primary" disabled={busy} onClick={createProject}>
                {busy ? 'Please wait...' : 'Create Project'}
              </WuButton>
            ) : (
              <WuButton variant="primary" disabled={!canContinue} onClick={goNext}>
                {busy ? 'Please wait...' : 'Continue'}
              </WuButton>
            )}
          </div>
        </div>
      </footer>

      <AddLocationModal
        open={addLocationOpen}
        onOpenChange={setAddLocationOpen}
        onSaved={(locationId) => {
          setLocationIds((ids) => (ids.includes(locationId) ? ids : [...ids, locationId]));
        }}
      />

      <AddToFieldTeamModal
        open={addAgentOpen}
        onOpenChange={setAddAgentOpen}
        defaultRole="FIELD_AGENT"
        onInvited={(agent) => {
          if (agent.roles.includes('FIELD_AGENT')) {
            setAgentIds((ids) => (ids.includes(agent.id) ? ids : [...ids, agent.id]));
          }
        }}
      />
    </div>
  );
}