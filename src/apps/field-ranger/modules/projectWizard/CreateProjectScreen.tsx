'use client';

import dynamic from 'next/dynamic';
import { format, isValid, parseISO } from 'date-fns';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { AddToFieldTeamModal } from '@field-ranger/components/shared/AddToFieldTeamModal';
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

type SurveyFolder = MockSurveyFolderId;

const SURVEY_PAGE_SIZE = 100;

function surveyStatusClass(status: MockSurveyOption['status']): string {
  switch (status) {
    case 'Active':
    case 'Published':
      return styles.statusActive;
    case 'Draft':
      return styles.statusDraft;
    case 'Paused':
      return styles.statusPaused;
    case 'Completed':
      return styles.statusCompleted;
    default:
      return styles.statusDraft;
  }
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

  const locationSelectOptions = useMemo((): SelectOption[] => {
    return projectLocations.map((l) => ({ value: l.id, label: l.name }));
  }, [projectLocations]);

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
          cell: ({ row }) => (
            <div className={styles.agentCell}>
              <span
                className={styles.avatar}
                style={{ backgroundColor: row.original.color }}
                aria-hidden
              >
                {initials(row.original.name)}
              </span>
              <span>{row.original.name}</span>
            </div>
          ),
        },
        { accessorKey: 'email', header: 'Email' },
        {
          id: 'phone',
          header: 'Phone',
          cell: ({ row }) => row.original.phone ?? '—',
        },
        {
          id: 'status',
          header: 'Status',
          cell: ({ row }) => {
            const status = row.original.status;
            if (status === 'ACTIVE') return 'Active';
            if (status === 'INVITED') return 'Invited';
            return status;
          },
        },
        {
          id: 'login',
          header: 'App login',
          cell: ({ row }) => {
            const agent = row.original;
            return (
              <span className={styles.chipInner}>
                Invite sent
                <WuButton
                  variant="link"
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
    <button
      type="button"
      className={`${styles.radioCard} ${qcConfig.autonomy === value ? styles.radioCardActive : ''}`}
      onClick={() => setQcConfig((c) => ({ ...c, autonomy: value }))}
    >
      <span className={styles.radioDot} aria-hidden />
      <span className={styles.radioBody}>
        <div className={styles.optionTitle}>{title}</div>
        <div className={styles.optionDesc}>{desc}</div>
      </span>
    </button>
  );

  const renderCaptureRadios = (
    groupName: string,
    value: AuditCapturePoint,
    onChange: (point: AuditCapturePoint) => void,
  ) => (
    <div>
      <div className={styles.auditLabel}>Capture points</div>
      <div className={styles.captureRadio}>
        {CAPTURE_POINT_OPTIONS.map((opt) => (
          <label key={opt.value} className={styles.captureOption}>
            <input
              type="radio"
              name={groupName}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
            />
            {opt.label}
          </label>
        ))}
      </div>
    </div>
  );

  const reviewEdit = (stepId: WizardStepId) => (
    <button
      type="button"
      className={styles.editBtn}
      aria-label={`Edit ${stepId}`}
      onClick={() => jumpToStep(stepId)}
    >
      ✎
    </button>
  );

  const renderReviewCard = (title: string, stepId: WizardStepId, children: ReactNode) => (
    <div className={styles.reviewCard}>
      <div className={styles.reviewCardHead}>
        <h3 className={styles.reviewCardTitle}>{title}</h3>
        {reviewEdit(stepId)}
      </div>
      {children}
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
                    <WuTooltip Content={STUDY_TYPE_INFO} position={{ side: 'top' }}>
                      <button
                        type="button"
                        className={styles.infoButton}
                        aria-label="About study type"
                      >
                        <span className="wm-info" aria-hidden />
                      </button>
                    </WuTooltip>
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
                          <span
                            className={`${styles.choiceRadio} ${selected ? styles.choiceRadioSelected : ''}`}
                            aria-hidden
                          />
                          <span className={styles.choiceText}>
                            <span className={styles.choiceTitle}>{opt.title}</span>
                            <span className={styles.choiceDescription}>{opt.description}</span>
                          </span>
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
                    <WuTooltip Content={COLLECTION_MODE_INFO} position={{ side: 'top' }}>
                      <button
                        type="button"
                        className={styles.infoButton}
                        aria-label="About collection mode"
                      >
                        <span className="wm-info" aria-hidden />
                      </button>
                    </WuTooltip>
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
                          <span
                            className={`${styles.choiceRadio} ${selected ? styles.choiceRadioSelected : ''}`}
                            aria-hidden
                          />
                          <span className={styles.choiceText}>
                            <span className={styles.choiceTitle}>{opt.title}</span>
                            <span className={styles.choiceDescription}>{opt.description}</span>
                          </span>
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
                      <WuTooltip Content={RESPONSES_INFO} position={{ side: 'top' }}>
                        <button
                          type="button"
                          className={styles.infoButton}
                          aria-label="About response target"
                        >
                          <span className="wm-info" aria-hidden />
                        </button>
                      </WuTooltip>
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
                            <span
                              className={`${styles.choiceRadio} ${selected ? styles.choiceRadioSelected : ''}`}
                              aria-hidden
                            />
                            <span className={styles.choiceText}>
                              <span className={styles.choiceTitleRow}>
                                <span className={styles.choiceTitle}>{opt.title}</span>
                                {opt.comingSoon ? (
                                  <span className={styles.comingSoonChip}>Coming soon</span>
                                ) : null}
                              </span>
                              <span className={styles.choiceDescription}>{opt.description}</span>
                            </span>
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
                  <button
                    key={folder.id}
                    type="button"
                    className={`${styles.folderBtn} ${surveyFolder === folder.id ? styles.folderBtnActive : ''}`}
                    onClick={() => setSurveyFolder(folder.id)}
                  >
                    <span className={`wm-folder ${styles.folderIcon}`} aria-hidden />
                    <span className={styles.folderLabel}>{folder.label}</span>
                  </button>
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
                    <span className={styles.surveyCount}>
                      {folderSurveys.length} survey{folderSurveys.length === 1 ? '' : 's'}
                    </span>
                    <div className={styles.surveyPager}>
                      <button
                        type="button"
                        className={styles.pagerBtn}
                        aria-label="Previous page"
                        disabled={surveyPage <= 0}
                        onClick={() => setSurveyPage((p) => Math.max(0, p - 1))}
                      >
                        ‹
                      </button>
                      <span className={styles.pagerRange}>{surveyRangeLabel}</span>
                      <button
                        type="button"
                        className={styles.pagerBtn}
                        aria-label="Next page"
                        disabled={surveyPage >= surveyPageCount - 1}
                        onClick={() =>
                          setSurveyPage((p) => Math.min(surveyPageCount - 1, p + 1))
                        }
                      >
                        ›
                      </button>
                    </div>
                  </div>
                </div>
                <div className={styles.surveyTableWrap}>
                  <div className={`${styles.surveyRow} ${styles.surveyRowHeader}`} aria-hidden>
                    <span />
                    <span>Survey</span>
                    <span>Status</span>
                    <span>Created on</span>
                    <span>Completed responses</span>
                  </div>
                  {pagedSurveys.length === 0 ? (
                    <div className={styles.surveyEmpty}>No surveys in this folder.</div>
                  ) : (
                    pagedSurveys.map((survey) => {
                      const isDraft = survey.status === 'Draft';
                      const selected = surveyId === survey.id;
                      return (
                        <button
                          key={survey.id}
                          type="button"
                          disabled={isDraft}
                          className={`${styles.surveyRow} ${selected ? styles.surveyRowSelected : ''} ${isDraft ? styles.surveyRowDisabled : ''}`}
                          onClick={() => {
                            if (!isDraft) setSurveyId(survey.id);
                          }}
                        >
                          <input
                            type="radio"
                            checked={selected}
                            disabled={isDraft}
                            onChange={() => setSurveyId(survey.id)}
                            aria-label={`Select ${survey.name}`}
                          />
                          <WuTooltip Content={survey.name} position={{ side: 'top' }}>
                            <span className={styles.surveyName}>{survey.name}</span>
                          </WuTooltip>
                          <span>
                            <span
                              className={`${styles.statusChip} ${surveyStatusClass(survey.status)}`}
                            >
                              {surveyStatusLabel(survey.status)}
                            </span>
                          </span>
                          <span className={styles.surveyMeta}>{survey.createdOn}</span>
                          <span className={styles.surveyMeta}>
                            {survey.completedResponses.toLocaleString()}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                {selectedSurvey ? (
                  <div className={styles.surveySelected}>
                    Selected: <strong>{selectedSurvey.name}</strong>
                    <span aria-hidden> · </span>
                    {selectedSurvey.questionCount} question
                    {selectedSurvey.questionCount === 1 ? '' : 's'}
                  </div>
                ) : (
                  <div className={styles.surveySelectedMuted}>Select a survey to continue</div>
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
          <div className={styles.formCard}>
            <div
              className={`${styles.masterCard} ${auditConfig.enabled ? styles.masterCardOn : ''}`}
            >
              <div>
                <div className={styles.masterTitle}>Audit Mode</div>
                <p className={styles.masterDesc}>
                  Turn on field auditing for this project and its linked survey.
                  {selectedSurvey
                    ? ` ${selectedSurvey.name} · ${selectedSurvey.questionCount} questions`
                    : ''}
                </p>
              </div>
              <WuToggle
                checked={auditConfig.enabled}
                onChange={(checked) => setAuditConfig((a) => ({ ...a, enabled: checked }))}
              />
            </div>

            <div className={styles.auditGrid}>
              <div className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}>
                <div className={styles.auditCardHeader}>
                  <span className={styles.auditCardTitle}>Record Audio</span>
                  <WuToggle
                    checked={auditConfig.recordAudio}
                    disabled={auditDisabled}
                    onChange={(checked) => setAuditConfig((a) => ({ ...a, recordAudio: checked }))}
                  />
                </div>
                <>
                  <div className={styles.auditLabel}>Start question</div>
                  <WuSelect
                    data={audioOptions}
                    accessorKey={{ value: 'value', label: 'label' }}
                    value={audioValue}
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
                  <div className={styles.auditLabel}>Duration</div>
                  <WuInput
                    variant="outlined"
                    value={formatDuration(auditConfig.audioDurationSeconds)}
                    onChange={(e) =>
                      setAuditConfig((a) => ({
                        ...a,
                        audioDurationSeconds: parseDuration(e.target.value),
                      }))
                    }
                  />
                  <p className={styles.previewLine}>
                    Records audio for the full duration of the interview window.
                  </p>
                </>
              </div>

              <div className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}>
                <div className={styles.auditCardHeader}>
                  <span className={styles.auditCardTitle}>Capture Picture</span>
                  <WuToggle
                    checked={auditConfig.capturePicture}
                    disabled={auditDisabled}
                    onChange={(checked) =>
                      setAuditConfig((a) => ({ ...a, capturePicture: checked }))
                    }
                  />
                </div>
                <>
                  {renderCaptureRadios('audit-picture', picturePoint, (point) =>
                    setAuditConfig((a) => ({
                      ...a,
                      pictureCapturePoint: point,
                      capturePoint: point,
                    })),
                  )}
                  <p className={styles.previewLine}>
                    Preview: {capturePreviewCount(picturePoint)} photo
                    {capturePreviewCount(picturePoint) === 1 ? '' : 's'} per interview
                  </p>
                </>
              </div>

              <div className={`${styles.auditCard} ${auditDisabled ? styles.auditCardDisabled : ''}`}>
                <div className={styles.auditCardHeader}>
                  <span className={styles.auditCardTitle}>Capture Location</span>
                  <WuToggle
                    checked={auditConfig.captureLocation}
                    disabled={auditDisabled}
                    onChange={(checked) =>
                      setAuditConfig((a) => ({ ...a, captureLocation: checked }))
                    }
                  />
                </div>
                <>
                  {renderCaptureRadios('audit-location', locationPoint, (point) =>
                    setAuditConfig((a) => ({ ...a, locationCapturePoint: point })),
                  )}
                  <p className={styles.previewLine}>
                    Preview: {capturePreviewCount(locationPoint)} GPS point
                    {capturePreviewCount(locationPoint) === 1 ? '' : 's'} per interview
                  </p>
                </>
              </div>
            </div>
            <p className={styles.footerNote}>
              Audio, photos and location are stored in QuestionPro with the response. Field keeps
              only these settings and sends them to the app when an agent syncs.
            </p>
          </div>
        );
      }

      case 'agents':
        return (
          <div className={styles.formCard}>
            <div className={styles.agentsToolbar}>
              <WuInput
                variant="outlined"
                placeholder="Search Field Team"
                value={agentSearch}
                onChange={(e) => setAgentSearch(e.target.value)}
              />
              <WuButton
                variant="primary"
                className={styles.agentsAddBtn}
                onClick={() => setAddAgentOpen(true)}
              >
                Add
              </WuButton>
            </div>
            {filteredAgents.length === 0 ? (
              <EmptyState
                title={
                  agentSearch.trim() ? 'No one matches your search.' : 'No one on your Field Team yet'
                }
                description={
                  agentSearch.trim()
                    ? ''
                    : 'Add field agents or QC reviewers to assign to this project.'
                }
              />
            ) : (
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
            )}
            <div className={styles.agentMeta}>
              <span className={styles.agentMetaText}>
                {filteredAgents.length} found · {agentIds.length} selected
              </span>
              <div className={styles.chips}>
                {selectedAgents.map((agent) => (
                  <WuChip
                    key={agent.id}
                    variant="secondary"
                    size="lg"
                    onClose={() => toggleAgent(agent.id)}
                  >
                    <span className={styles.chipInner}>
                      <span className={styles.avatar} style={{ background: agent.color }}>
                        {initials(agent.name)}
                      </span>
                      {agent.name}
                    </span>
                  </WuChip>
                ))}
              </div>
            </div>
          </div>
        );

      case 'locations':
        return (
          <div className={styles.formCard}>
            <p className={styles.locIntro}>
              Optional. Pick where this project&apos;s interviews happen, and narrow agents to some of
              them. You can change this later in the project&apos;s Settings.
            </p>
            <div className={styles.locCard}>
              <h3 className={styles.locCardTitle}>Interview locations</h3>
              <p className={styles.locCardDesc}>
                Where this project&apos;s interviews are meant to happen. AI Quality Control can flag
                interviews whose phone GPS is outside them.
              </p>
              {activeLocations.length === 0 ? (
                <div className={styles.locEmpty}>
                  <span>
                    Your account has no locations yet. Add the places this project&apos;s interviews
                    happen at.
                  </span>
                  <WuButton variant="primary" onClick={() => setAddLocationOpen(true)}>
                    + Add location
                  </WuButton>
                </div>
              ) : null}
              {activeLocations.length > 0 ? (
                <>
                  <div className={styles.sectionTitle} style={{ marginTop: 0 }}>
                    Project locations
                  </div>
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
                      {activeLocations
                        .filter((l) => !locationIds.includes(l.id))
                        .map((loc) => (
                          <WuButton
                            key={loc.id}
                            variant="link"
                            onClick={() => setLocationIds((ids) => [...ids, loc.id])}
                          >
                            + {loc.name}
                          </WuButton>
                        ))}
                    </div>
                    <WuButton variant="outlined" onClick={() => setAddLocationOpen(true)}>
                      + Add location
                    </WuButton>
                  </div>
                  <p className={styles.manageLink}>
                    Manage the list on the{' '}
                    <WuButton variant="link" onClick={() => navigate('/locations')}>
                      Locations page
                    </WuButton>
                    .
                  </p>
                  {selectedAgents.length > 0 ? (
                    <div className={styles.agentList}>
                      <div className={styles.sectionTitle}>Agent locations</div>
                      <p className={styles.sectionHint}>
                        Narrow an agent to some of the project&apos;s locations. Left empty, the agent
                        may interview at any of them.
                      </p>
                      {selectedAgents.map((agent) => (
                        <div key={agent.id} className={styles.agentLocRow}>
                          <span className={styles.agentLocName}>{agent.name}</span>
                          <div className={styles.locSelectGrow}>
                            <WuSelect
                              multiple
                              data={locationSelectOptions}
                              accessorKey={{ value: 'value', label: 'label' }}
                              placeholder="All project locations"
                              value={locationSelectOptions.filter((o) =>
                                (agentLocationMap[agent.id] ?? []).includes(o.value),
                              )}
                              onSelect={(selected) => {
                                const picked = Array.isArray(selected)
                                  ? selected
                                  : selected
                                    ? [selected]
                                    : [];
                                const ids = picked
                                  .filter(
                                    (o): o is SelectOption =>
                                      Boolean(o) &&
                                      typeof o === 'object' &&
                                      'value' in o &&
                                      typeof (o as SelectOption).value === 'string',
                                  )
                                  .map((o) => o.value);
                                setAgentLocationMap((prev) => ({ ...prev, [agent.id]: ids }));
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>
        );

      case 'contacts':
        return (
          <div className={styles.formCard}>
            <WizardContactsStep
              collectionMode={basic.collectionMode}
              contacts={wizardContacts}
              selectedAgents={selectedAgents}
              onChange={setWizardContacts}
            />
          </div>
        );

      case 'qc':
        return (
          <div className={styles.formCard}>
            <div
              className={`${styles.masterCard} ${qcConfig.enabled ? styles.masterCardOn : ''}`}
            >
              <div>
                <div className={styles.masterTitle}>AI quality control</div>
                <p className={styles.masterDesc}>
                  An AI agent checks every response as it syncs, calls the respondent back when
                  something looks off, and approves or rejects it. Only responses collected while
                  this is on are checked.
                </p>
              </div>
              <WuToggle
                checked={qcConfig.enabled}
                onChange={(checked) => setQcConfig((c) => ({ ...c, enabled: checked }))}
              />
            </div>
            {qcConfig.enabled ? (
              <>
                <div className={styles.sectionTitle}>Autonomy</div>
                <p className={styles.sectionHint}>How much the agent may decide without you.</p>
                <div className={styles.radioGrid3}>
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
                <p className={styles.sliderLabel}>
                  Ask me when the agent is less than <strong>{qcConfig.escalationThreshold}%</strong>{' '}
                  sure
                </p>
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
                  <span>50% · asks rarely</span>
                  <span>95% · asks often</span>
                </div>
                <div className={styles.sectionTitle}>Checks</div>
                <p className={styles.sectionHint}>
                  What gets a response flagged. Screening rules can be added later under Quality
                  Control → AI Quality Control.
                </p>
                <div className={styles.radioGrid3}>
                  <div className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <span className={styles.optionTitle}>Speeding</span>
                      <WuToggle
                        checked={qcConfig.speedingEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, speedingEnabled: checked }))
                        }
                      />
                    </div>
                    <p className={styles.optionDesc}>
                      Flag interviews finished in under 40% of the usual time.
                    </p>
                  </div>
                  <div className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <span className={styles.optionTitle}>AI answer review</span>
                      <WuToggle
                        checked={qcConfig.aiAnswerReviewEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, aiAnswerReviewEnabled: checked }))
                        }
                      />
                    </div>
                    <p className={styles.optionDesc}>
                      The AI reads every answer for straightlined grids, junk text and contradictions.
                    </p>
                  </div>
                  <div className={styles.checkCard}>
                    <div className={styles.checkHeader}>
                      <span className={styles.optionTitle}>QuestionPro&apos;s quality signals</span>
                      <WuToggle
                        checked={qcConfig.questionproSignalsEnabled}
                        onChange={(checked) =>
                          setQcConfig((c) => ({ ...c, questionproSignalsEnabled: checked }))
                        }
                      />
                    </div>
                    <p className={styles.optionDesc}>
                      Flag responses QuestionPro marks as duplicates or low quality.
                    </p>
                  </div>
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
                <div className={styles.sectionTitle}>Call-back</div>
                <p className={styles.sectionHint}>
                  The agent phones the respondent of a flagged response to confirm the interview
                  happened.
                </p>
                <div className={styles.callbackCard}>
                  <div className={styles.checkHeader}>
                    <span className={styles.optionTitle}>
                      Call respondents back when a response is flagged
                    </span>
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
                </div>
              </>
            ) : null}
          </div>
        );

      case 'review': {
        const collectionLabel =
          basic.collectionMode === 'OPEN' ? 'Open / Intercept' : 'Assigned contacts';
        const auditLines = auditReviewLines(auditConfig);
        const locationSummary =
          projectLocations.length > 0
            ? projectLocations.map((l) => l.name).join(', ')
            : '—';
        return (
          <div className={styles.gridReview}>
            <div className={styles.reviewStack}>
              {renderReviewCard(
                'BASIC DETAILS',
                'basic',
                <>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Project Name</span>
                    <span className={styles.reviewRowValue}>{basic.name || '—'}</span>
                  </div>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Collection Mode</span>
                    <span className={styles.reviewRowValue}>{collectionLabel}</span>
                  </div>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Study Type</span>
                    <span className={styles.reviewRowValue}>
                      {basic.studyType === 'LONGITUDINAL'
                        ? 'Longitudinal / Case-Based'
                        : 'Single survey'}
                    </span>
                  </div>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Response target</span>
                    <span className={styles.reviewRowValue}>
                      {basic.responseMode === 'NONE'
                        ? 'None'
                        : basic.responseMode === 'QUOTA'
                          ? 'Quotas (coming soon)'
                          : basic.responseTarget != null
                            ? `Open · ${basic.responseTarget.toLocaleString()}`
                            : 'Open · no target set'}
                    </span>
                  </div>
                </>,
              )}
              {renderReviewCard(
                'DESCRIPTION',
                'basic',
                <p className={styles.reviewLine}>{basic.description.trim() || '—'}</p>,
              )}
              {renderReviewCard(
                'SURVEY',
                'survey',
                <>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Survey Name</span>
                    <span className={styles.reviewRowValue}>
                      {selectedSurvey?.name ?? '—'}
                    </span>
                  </div>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Questions</span>
                    <span className={styles.reviewRowValue}>
                      {selectedSurvey ? String(selectedSurvey.questionCount) : '—'}
                    </span>
                  </div>
                  <div className={styles.reviewRow}>
                    <span className={styles.reviewRowLabel}>Estimated Time</span>
                    <span className={styles.reviewRowValue}>
                      {selectedSurvey ? `${selectedSurvey.estimatedMinutes} min` : '—'}
                    </span>
                  </div>
                </>,
              )}
              {renderReviewCard(
                'AUDIT MODE',
                'audit',
                auditLines.map((line) => (
                  <p key={line} className={styles.reviewLine}>
                    {line}
                  </p>
                )),
              )}
              {renderReviewCard(
                'LOCATIONS',
                'locations',
                <p className={styles.reviewLine}>{locationSummary}</p>,
              )}
              {basic.collectionMode === 'ASSIGNED'
                ? renderReviewCard(
                    'CONTACTS',
                    'contacts',
                    <p className={styles.reviewLine}>
                      {wizardContacts.length > 0
                        ? `${wizardContacts.length} contact${wizardContacts.length === 1 ? '' : 's'}`
                        : 'None added'}
                    </p>,
                  )
                : null}
              {renderReviewCard(
                'AI QUALITY CONTROL',
                'qc',
                <>
                  <p className={styles.reviewLine}>
                    {qcConfig.enabled
                      ? autonomyReviewLine(qcConfig.autonomy, qcConfig.escalationThreshold)
                      : 'AI QC is off'}
                  </p>
                  {qcConfig.enabled ? (
                    <>
                      <p className={styles.reviewLine}>{qcChecksLine(qcConfig)}</p>
                      {qcConfig.callbackEnabled ? (
                        <p className={styles.reviewLine}>
                          Calls respondents back when a response is flagged
                        </p>
                      ) : null}
                    </>
                  ) : null}
                </>,
              )}
              {renderReviewCard(
                'SPOT-CHECK %',
                'qc',
                <p className={styles.reviewLine}>{qcConfig.spotCheckPercent}%</p>,
              )}
              {renderReviewCard(
                'AGENCY NAME',
                'qc',
                <p className={styles.reviewLine}>{qcConfig.agencyName.trim() || '—'}</p>,
              )}
              {renderReviewCard(
                'AGENTS',
                'agents',
                <>
                  <p className={styles.reviewLine}>
                    <strong>
                      {agentIds.length} selected
                    </strong>
                  </p>
                  {selectedAgents.length > 0 ? (
                    <div className={styles.agentList}>
                      {selectedAgents.map((a) => (
                        <div key={a.id} className={styles.agentCell}>
                          <span className={styles.avatar} style={{ background: a.color }}>
                            {initials(a.name)}
                          </span>
                          <span>{a.name}</span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </>,
              )}
            </div>
            <div>
              <div className={styles.sidebarCard}>
                <h4 className={styles.sidebarTitle}>SUMMARY</h4>
                <div className={styles.reviewRow}>
                  <span className={styles.reviewRowLabel}>Field Team</span>
                  <span className={styles.reviewRowValue}>{agentIds.length}</span>
                </div>
              </div>
              <div className={styles.sidebarCard}>
                <h4 className={styles.sidebarTitle}>CHECKLIST</h4>
                <div className={styles.checkListRow}>
                  <span>Survey selected</span>
                  {surveyId ? (
                    <span className={styles.readyChip}>✓ Ready</span>
                  ) : (
                    <span>Needs attention</span>
                  )}
                </div>
                <div className={styles.checkListRow}>
                  <span>Field Team</span>
                  {agentIds.length > 0 ? (
                    <span className={styles.readyChip}>✓ Ready</span>
                  ) : (
                    <span>Needs attention</span>
                  )}
                </div>
              </div>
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
            <span aria-hidden>/</span>
            <span>New Project</span>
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
            <h1 className={styles.pageTitle}>{currentStepMeta.label}</h1>
            <p className={styles.pageSubtitle}>{currentStepMeta.subtitle}</p>
          </div>
          <div className={styles.formColumn}>
            {renderStepContent()}
            {stepError ? <p className={styles.error}>{stepError}</p> : null}
          </div>
        </div>
      </div>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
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
          <div className={styles.footerRight}>
            {!isReview ? (
              <WuButton variant="link" disabled={busy} onClick={() => saveDraftToStore(true)}>
                Save as Draft
              </WuButton>
            ) : null}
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