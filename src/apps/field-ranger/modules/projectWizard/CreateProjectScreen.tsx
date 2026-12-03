'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { IWuTableColumnDef, IWuTableRowSelection } from '@npm-questionpro/wick-ui-lib';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import { EmptyState } from '@field-ranger/components/shared/EmptyState';
import { Stepper, type StepperStep } from '@field-ranger/components/shared/Stepper';
import {
  MOCK_SURVEYS,
  addAgent,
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
  MockSurveyOption,
  Project,
  QcAutonomy,
  QcConfig,
  StudyType,
} from '@field-ranger/types/models';

import { AddLocationModal } from './AddLocationModal';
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
const WuModal = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModal })),
  { ssr: false },
);
const WuModalHeader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalHeader })),
  { ssr: false },
);
const WuModalContent = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalContent })),
  { ssr: false },
);
const WuModalFooter = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalFooter })),
  { ssr: false },
);
const WuModalClose = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuModalClose })),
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

type SurveyFolder = MockSurveyOption['folder'];

type SelectOption = { value: string; label: string };

function stepIndexForId(id: WizardStepId): number {
  return WIZARD_STEPS.findIndex((s) => s.id === id);
}

function initFromProject(project: Project): {
  basic: CreateProjectWizardDraft['basicDetails'];
  surveyId: string | null;
  agentIds: string[];
  locationIds: string[];
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
} {
  return {
    basic: {
      name: project.name,
      description: project.description,
      studyType: project.studyType,
      collectionMode: project.collectionMode,
      startDate: project.startDate,
      endDate: project.endDate,
    },
    surveyId: project.questionproSurveyId,
    agentIds: [...project.agentIds],
    locationIds: [...project.locationIds],
    auditConfig: normalizeAudit(project.auditConfig),
    qcConfig: normalizeQc(project.qcConfig),
  };
}

function resetWizardState(): {
  basic: CreateProjectWizardDraft['basicDetails'];
  surveyId: string | null;
  auditConfig: AuditConfig;
  qcConfig: QcConfig;
  agentIds: string[];
  locationIds: string[];
  agentLocationMap: Record<string, string[]>;
} {
  return {
    basic: { ...EMPTY_BASIC },
    surveyId: null,
    auditConfig: { ...DEFAULT_AUDIT },
    qcConfig: { ...DEFAULT_QC },
    agentIds: [],
    locationIds: [],
    agentLocationMap: {},
  };
}

export function CreateProjectScreen() {
  useFrPageClass('fr-create-project-page');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useWuShowToast();
  const { projects, agents, locations } = useMockStore();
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
  const [showDraftNotice, setShowDraftNotice] = useState(false);

  const [basic, setBasic] = useState<CreateProjectWizardDraft['basicDetails']>({ ...EMPTY_BASIC });
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [auditConfig, setAuditConfig] = useState<AuditConfig>({ ...DEFAULT_AUDIT });
  const [qcConfig, setQcConfig] = useState<QcConfig>({ ...DEFAULT_QC });
  const [agentIds, setAgentIds] = useState<string[]>([]);
  const [locationIds, setLocationIds] = useState<string[]>([]);
  const [agentLocationMap, setAgentLocationMap] = useState<Record<string, string[]>>({});

  const [surveyFolder, setSurveyFolder] = useState<SurveyFolder>('my-surveys');
  const [surveySearch, setSurveySearch] = useState('');
  const [agentSearch, setAgentSearch] = useState('');
  const [addAgentOpen, setAddAgentOpen] = useState(false);
  const [addLocationOpen, setAddLocationOpen] = useState(false);
  const [newAgent, setNewAgent] = useState({ name: '', email: '', phone: '' });

  const currentStepId = WIZARD_STEPS[stepIndex]?.id ?? 'basic';
  const currentMeta = WIZARD_STEPS[stepIndex] ?? WIZARD_STEPS[0];
  const isReview = currentStepId === 'review';

  const selectedSurvey = useMemo(
    () => MOCK_SURVEYS.find((s) => s.id === surveyId) ?? null,
    [surveyId],
  );

  useEffect(() => {
    const stored = readWizardDraft();
    const hydrated = existingProject ? initFromProject(existingProject) : null;

    if (stored && (stored.projectId === draftParam || !draftParam)) {
      setProjectId(stored.projectId ?? projectId);
      setBasic(stored.basicDetails ?? { ...EMPTY_BASIC });
      setSurveyId(stored.surveyId);
      setAgentIds(stored.agentIds ?? []);
      setLocationIds(stored.locationIds ?? []);
      setAgentLocationMap(stored.agentLocationMap ?? {});
      setAuditConfig(normalizeAudit(stored.auditConfig));
      setQcConfig(normalizeQc(stored.qcConfig));
      setStepIndex(Math.min(Math.max(0, stored.currentStep), WIZARD_STEPS.length - 1));
      setShowDraftNotice(true);
    } else if (hydrated) {
      setBasic(hydrated.basic);
      setSurveyId(hydrated.surveyId);
      setAgentIds(hydrated.agentIds);
      setLocationIds(hydrated.locationIds);
      setAuditConfig(hydrated.auditConfig);
      setQcConfig(hydrated.qcConfig);
      setStepIndex(
        existingProject?.wizardStep
          ? Math.min(Math.max(0, existingProject.wizardStep - 1), WIZARD_STEPS.length - 1)
          : 0,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftParam, existingProject?.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [stepIndex]);

  const persistDraft = useCallback(() => {
    const draft: CreateProjectWizardDraft = {
      projectId,
      currentStep: stepIndex,
      basicDetails: basic,
      surveyId,
      auditConfig,
      qcConfig,
      agentIds,
      locationIds,
      agentLocationMap,
      wizardContacts: [],
      savedAt: new Date().toISOString(),
    };
    saveWizardDraft(draft);
  }, [
    agentIds,
    agentLocationMap,
    auditConfig,
    basic,
    locationIds,
    projectId,
    qcConfig,
    stepIndex,
    surveyId,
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
  }, [basic.name, currentStepId, surveyId]);

  const stepperSteps = useMemo((): StepperStep[] => {
    return WIZARD_STEPS.map((step, index) => {
      let state: StepperStep['state'] = 'pending';
      if (index < stepIndex) state = invalidSteps.has(step.id) ? 'invalid' : 'completed';
      if (index === stepIndex) state = invalidSteps.has(step.id) ? 'invalid' : 'active';
      return { id: step.id, label: step.label, state, stepNumber: index + 1 };
    });
  }, [invalidSteps, stepIndex]);

  const folderSurveys = useMemo(() => {
    const term = surveySearch.trim().toLowerCase();
    return MOCK_SURVEYS.filter((s) => {
      if (s.folder !== surveyFolder) return false;
      if (!term) return true;
      return s.name.toLowerCase().includes(term);
    });
  }, [surveyFolder, surveySearch]);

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
          wizardContacts: [],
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
        wizardContacts: [],
        auditConfig,
        qcConfig,
        wizardStep: WIZARD_STEPS.length,
      });
      clearWizardDraft();
      setBusy(false);
      showToast({ message: 'Project created successfully', variant: 'success' });
      navigate(`/projects/${projectId}/overview`);
    });
  }, [
    agentIds,
    auditConfig,
    basic,
    locationIds,
    navigate,
    projectId,
    qcConfig,
    showToast,
    surveyId,
    validateStep,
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
    setStepIndex((i) => Math.min(i + 1, WIZARD_STEPS.length - 1));
  };

  const goBack = () => {
    setStepError(null);
    setStepIndex((i) => Math.max(0, i - 1));
  };

  const jumpToStep = (id: string) => {
    const index = WIZARD_STEPS.findIndex((s) => s.id === id);
    if (index >= 0 && index < stepIndex) {
      setStepError(null);
      setStepIndex(index);
    }
  };

  const handleStartOver = () => {
    clearWizardDraft();
    const fresh = resetWizardState();
    setProjectId(generateProjectId());
    setBasic(fresh.basic);
    setSurveyId(fresh.surveyId);
    setAuditConfig(fresh.auditConfig);
    setQcConfig(fresh.qcConfig);
    setAgentIds(fresh.agentIds);
    setLocationIds(fresh.locationIds);
    setAgentLocationMap(fresh.agentLocationMap);
    setStepIndex(0);
    setInvalidSteps(new Set());
    setStepError(null);
    setShowDraftNotice(false);
    setSurveySearch('');
    setAgentSearch('');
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

  const submitNewAgent = () => {
    const name = newAgent.name.trim() || 'New Field Agent';
    const email = newAgent.email.trim() || `agent.${Date.now()}@example.in`;
    const agent = addAgent({ name, email, phone: newAgent.phone, roles: ['FIELD_AGENT'] });
    setAgentIds((ids) => [...ids, agent.id]);
    setAddAgentOpen(false);
    setNewAgent({ name: '', email: '', phone: '' });
    showToast({ message: 'Agent added.', variant: 'success' });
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
      case 'basic':
        return (
          <div className={styles.formCard}>
            <div className={styles.fieldStack}>
              <WuFormGroup
                Label={
                  <WuLabel>
                    Project Name
                    <span className={styles.requiredMark} aria-hidden>
                      *
                    </span>
                  </WuLabel>
                }
                Input={
                  <WuInput
                    variant="outlined"
                    placeholder="e.g. Urban Customer Satisfaction Q1"
                    value={basic.name}
                    onChange={(e) => setBasic((b) => ({ ...b, name: e.target.value }))}
                  />
                }
              />
              <WuFormGroup
                Label={<WuLabel>Description (optional)</WuLabel>}
                Input={
                  <WuTextarea
                    placeholder="Briefly describe the goals and scope of this project..."
                    rows={4}
                    value={basic.description}
                    onChange={(e) => setBasic((b) => ({ ...b, description: e.target.value }))}
                  />
                }
              />
            </div>

            <div className={styles.sectionTitle}>Study Type</div>
            <p className={styles.sectionHint}>
              Choose whether this project is one-time or longitudinal.
            </p>
            <div className={styles.radioGrid}>
              <button
                type="button"
                className={`${styles.radioCard} ${basic.studyType === 'SINGLE' ? styles.radioCardActive : ''}`}
                onClick={() => setBasic((b) => ({ ...b, studyType: 'SINGLE' as StudyType }))}
              >
                <span className={styles.radioDot} aria-hidden />
                <span className={styles.radioBody}>
                  <div className={styles.optionTitle}>Single Survey Collection</div>
                  <div className={styles.optionDesc}>Collect one response per contact.</div>
                  <div className={styles.badgeRow}>
                    <span className={styles.oneTimeChip}>ONE-TIME</span>
                  </div>
                </span>
              </button>
              <div className={`${styles.radioCard} ${styles.radioCardDisabled}`} aria-disabled>
                <span className={styles.radioDot} aria-hidden />
                <span className={styles.radioBody}>
                  <div className={styles.optionTitle}>Longitudinal / Case-Based Study</div>
                  <div className={styles.optionDesc}>
                    Track the same contact across multiple visits.
                  </div>
                  <div className={styles.badgeRow}>
                    <WuChip variant="secondary" size="sm">
                      COMING SOON
                    </WuChip>
                  </div>
                </span>
              </div>
            </div>

            <div className={styles.sectionTitle}>Collection Mode</div>
            <p className={styles.sectionHint}>
              Choose assigned contacts or open/intercept collection.
            </p>
            <div className={styles.radioGrid}>
              {(['OPEN', 'ASSIGNED'] as CollectionMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`${styles.radioCard} ${basic.collectionMode === mode ? styles.radioCardActive : ''}`}
                  onClick={() => setBasic((b) => ({ ...b, collectionMode: mode }))}
                >
                  <span className={styles.radioDot} aria-hidden />
                  <span className={styles.radioBody}>
                    <div className={styles.optionTitle}>
                      {mode === 'OPEN' ? 'Open / Intercept' : 'Assigned'}
                    </div>
                    <div className={styles.optionDesc}>
                      {mode === 'OPEN'
                        ? 'Collect from anyone in the field'
                        : 'Use predefined contacts and assign to agents'}
                    </div>
                  </span>
                </button>
              ))}
            </div>
            {basic.collectionMode === 'OPEN' ? (
              <div className={styles.infoNotice}>
                Contacts step is disabled for Open / Intercept collection
              </div>
            ) : null}

            <div className={styles.sectionTitle}>Project Timeline</div>
            <p className={styles.sectionHint}>Set an optional start and end date.</p>
            <div className={styles.dateGrid}>
              <WuFormGroup
                Label={<WuLabel>Start Date (optional)</WuLabel>}
                Input={
                  <WuInput
                    type="date"
                    variant="outlined"
                    placeholder="dd-mm-yyyy"
                    value={basic.startDate ?? ''}
                    onChange={(e) =>
                      setBasic((b) => ({ ...b, startDate: e.target.value || null }))
                    }
                  />
                }
              />
              <WuFormGroup
                Label={<WuLabel>End Date (optional)</WuLabel>}
                Input={
                  <WuInput
                    type="date"
                    variant="outlined"
                    placeholder="dd-mm-yyyy"
                    min={basic.startDate ?? undefined}
                    value={basic.endDate ?? ''}
                    onChange={(e) => setBasic((b) => ({ ...b, endDate: e.target.value || null }))}
                  />
                }
              />
            </div>
          </div>
        );

      case 'survey':
        return (
          <div className={styles.formCard}>
            <p className={styles.sectionHint}>
              Select the QuestionPro survey to use for this project.
            </p>
            <div className={styles.surveyLayout}>
              <div className={styles.folderList}>
                <button
                  type="button"
                  className={`${styles.folderBtn} ${surveyFolder === 'my-surveys' ? styles.folderBtnActive : ''}`}
                  onClick={() => setSurveyFolder('my-surveys')}
                >
                  My Surveys
                </button>
                <button
                  type="button"
                  className={`${styles.folderBtn} ${surveyFolder === 'temporary' ? styles.folderBtnActive : ''}`}
                  onClick={() => setSurveyFolder('temporary')}
                >
                  Temporary survey
                </button>
              </div>
              <div className={styles.surveyPane}>
                <div className={styles.surveyToolbar}>
                  <WuInput
                    variant="outlined"
                    placeholder="Search"
                    value={surveySearch}
                    onChange={(e) => setSurveySearch(e.target.value)}
                  />
                  <span className={styles.surveyCount}>
                    {folderSurveys.length} survey{folderSurveys.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className={styles.surveyTableWrap}>
                  <div className={`${styles.surveyRow} ${styles.surveyRowHeader}`} aria-hidden>
                    <span />
                    <span>Survey</span>
                    <span>Status</span>
                    <span>Created on</span>
                  </div>
                  {folderSurveys.map((survey) => {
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
                        <WuTooltip Content={survey.name} position="top">
                          <span className={styles.surveyName}>{survey.name}</span>
                        </WuTooltip>
                        <span>{survey.status}</span>
                        <span>{survey.createdOn}</span>
                      </button>
                    );
                  })}
                </div>
                {selectedSurvey ? (
                  <p className={styles.surveySelected}>
                    Selected: <strong>{selectedSurvey.name}</strong> · {selectedSurvey.questionCount}{' '}
                    questions
                  </p>
                ) : null}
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
                placeholder="Search agents"
                value={agentSearch}
                onChange={(e) => setAgentSearch(e.target.value)}
              />
              <WuButton variant="primary" onClick={() => setAddAgentOpen(true)}>
                Add New Agent
              </WuButton>
            </div>
            {filteredAgents.length === 0 ? (
              <EmptyState
                title={agentSearch.trim() ? 'No agents match your search.' : 'No agents yet'}
                description={
                  agentSearch.trim() ? '' : 'Add field agents to assign to this project.'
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
                {filteredAgents.length} agent{filteredAgents.length === 1 ? '' : 's'} found ·{' '}
                {agentIds.length} selected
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
                      Single Survey{' '}
                      <WuChip variant="secondary" size="sm">
                        One-time
                      </WuChip>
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
                      {agentIds.length} agent{agentIds.length === 1 ? '' : 's'} added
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
                  <span className={styles.reviewRowLabel}>Total agents</span>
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
                  <span>Agents added</span>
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
          <nav style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <WuButton variant="link" onClick={() => navigate('/projects')}>
              Projects
            </WuButton>
            <span aria-hidden>/</span>
            <span>New Project</span>
          </nav>
          <h1 className={styles.title}>Create Project</h1>
          <p className={styles.subtitle}>{currentMeta.subtitle}</p>
          {showDraftNotice ? (
            <div className={styles.draftNotice}>
              <span>Resumed your draft</span>
              <div className={styles.draftActions}>
                <WuButton variant="link" onClick={handleStartOver}>
                  Start over
                </WuButton>
                <WuButton variant="link" onClick={() => setShowDraftNotice(false)}>
                  Dismiss
                </WuButton>
              </div>
            </div>
          ) : null}
          <div className={styles.stepperWrap}>
            <Stepper
              steps={stepperSteps}
              onStepClick={(id) => jumpToStep(id as WizardStepId)}
            />
          </div>
        </div>
      </header>

      <div ref={scrollRef} className={styles.scrollBody}>
        {renderStepContent()}
        {stepError ? <p className={styles.error}>{stepError}</p> : null}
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

      {addAgentOpen ? (
        <WuModal open={addAgentOpen} onOpenChange={setAddAgentOpen} variant="action" size="sm">
          <WuModalHeader>Add New Agent</WuModalHeader>
          <WuModalContent>
            <div className={styles.fieldStack}>
              <WuInput
                variant="outlined"
                placeholder="Agent name"
                value={newAgent.name}
                onChange={(e) => setNewAgent((a) => ({ ...a, name: e.target.value }))}
              />
              <WuInput
                variant="outlined"
                placeholder="agent@example.com"
                value={newAgent.email}
                onChange={(e) => setNewAgent((a) => ({ ...a, email: e.target.value }))}
              />
              <WuInput
                variant="outlined"
                placeholder="555-0100"
                value={newAgent.phone}
                onChange={(e) => setNewAgent((a) => ({ ...a, phone: e.target.value }))}
              />
            </div>
          </WuModalContent>
          <WuModalFooter style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <WuModalClose variant="outlined">Cancel</WuModalClose>
            <WuButton variant="primary" onClick={submitNewAgent}>
              Add agent
            </WuButton>
          </WuModalFooter>
        </WuModal>
      ) : null}
    </div>
  );
}