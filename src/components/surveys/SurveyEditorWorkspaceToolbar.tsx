'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname, useRouter } from 'next/navigation';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { NavLink } from '@/components/surveys/NavLink';
import { TestResponsesTrigger } from '@/components/surveys/TestResponsesTrigger';
import { SurveyWorkspaceToolIcons } from '@/components/surveys/SurveyWorkspaceToolIcons';
import {
  PublishLicenseConflictModal,
  type PublishLicenseModalView,
} from '@/components/surveys/PublishLicenseConflictModal';
import { useSurveyFooterBrand } from '@/components/surveys/useSurveyFooterBrand';
import { useSurveyWorkspaceSections } from '@/components/surveys/SurveyWorkspaceSectionsContext';
import {
  usePhishingScanReviewing,
  usePublishSendPaused,
} from '@/hooks/usePhishingPublishHold';
import {
  collectSurveyLicenseConflicts,
  getUserPlanLicense,
  type SurveyLicenseConflict,
} from '@/data/mock-add-question-types';
import {
  SURVEY_WORKSPACE_TOOLS,
  type SurveyWorkspaceTool,
} from '@/components/surveys/survey-workspace-tools';
import {
  readSurveyApprovalState,
  subscribeSurveyApprovalState,
  surveyHasApprovalTab,
  writeSurveyApprovalState,
  SURVEY_APPROVAL_OWNER_NAME,
  createApprovalActivity,
  getPrototypeSurveyApprovalDueDate,
  type SurveyReviewer,
} from '@/data/mock-survey-approval';
import { deliverReviewRequestEmail } from '@/data/mock-survey-reviewer-inbox';
import { getSurveyById } from '@/data/get-survey-by-id';
import { isAiLensSurvey, MOCK_AI_LENS_FINDINGS, summarizeAiLensFindings } from '@/data/mock-ai-lens';
import {
  buildSurveyFullPreviewSession,
  openSurveyFullPreview,
} from '@/data/survey-full-preview-session';
import {
  PHISHING_ACCOUNT_REVIEW_COPY,
  PHISHING_SCAN_TOOLTIP,
  runPublishRiskScan,
} from '@/data/mock-phishing-publish-hold';
import { SendSurveyForReviewModal } from '@/components/surveys/SendSurveyForReviewModal';
import { SurveyVersionsModal } from '@/components/surveys/SurveyVersionsModal';
import type { SurveyVersion } from '@/data/mock-survey-versions';
import styles from './SurveyEditorWorkspaceToolbar.module.css';

const WuSecondaryNavbar = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSecondaryNavbar })),
  { ssr: false }
);

const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false }
);

const WuLoader = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuLoader })),
  { ssr: false }
);

const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenu })),
  { ssr: false }
);

const WuMenuItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuItem })),
  { ssr: false }
);

const SURVEY_VERSION_TOOLTIP = 'Survey Version';
const PATH_SIMULATOR_TOOLTIP = 'Path Simulator';
const APPROVAL_PUBLISH_TOOLTIP =
  'A reviewer publishes this survey after they approve it.';

type PublishMode = 'draft' | 'review' | 'publish';

const STATUS_OPTIONS: Array<{
  value: PublishMode;
  label: string;
  description: string;
}> = [
  {
    value: 'draft',
    label: 'Draft',
    description: 'Editing only. Data collection is paused.',
  },
  {
    value: 'review',
    label: 'Review',
    description: 'Send for review before publishing.',
  },
  {
    value: 'publish',
    label: 'Publish',
    description: 'Make the survey live and collect responses.',
  },
];

function statusTriggerClass(mode: PublishMode): string {
  if (mode === 'publish') return styles.statusTriggerLive;
  if (mode === 'review') return styles.statusTriggerReview;
  return styles.statusTriggerDraft;
}

function statusLabel(mode: PublishMode): string {
  if (mode === 'publish') return 'Publish';
  if (mode === 'review') return 'Review';
  return 'Draft';
}

function statusMenuDotClass(mode: PublishMode): string {
  if (mode === 'publish') return styles.statusMenuDotLive;
  if (mode === 'review') return styles.statusMenuDotReview;
  return styles.statusMenuDotDraft;
}

function getToolHref(tool: SurveyWorkspaceTool, surveyId: number): string | null {
  if (tool === 'workspace') return `/surveys/${surveyId}`;
  if (tool === 'design') return `/surveys/${surveyId}/design`;
  if (tool === 'media-library') return `/surveys/${surveyId}/media-library`;
  if (tool === 'advance-quotas') return `/surveys/${surveyId}/advance-quotas`;
  if (tool === 'settings') return `/surveys/${surveyId}/settings`;
  return null;
}

function getActiveTool(pathname: string, surveyId: number): SurveyWorkspaceTool {
  if (pathname === `/surveys/${surveyId}/design`) return 'design';
  if (pathname === `/surveys/${surveyId}/media-library`) return 'media-library';
  if (pathname === `/surveys/${surveyId}/advance-quotas`) return 'advance-quotas';
  if (pathname === `/surveys/${surveyId}/settings`) return 'settings';
  if (
    pathname === `/surveys/${surveyId}/languages` ||
    pathname === `/surveys/${surveyId}/finish-options` ||
    pathname === `/surveys/${surveyId}/variables`
  ) {
    return 'settings';
  }
  return 'workspace';
}

interface SurveyEditorWorkspaceToolbarProps {
  surveyId: number;
}

export function SurveyEditorWorkspaceToolbar({
  surveyId,
}: SurveyEditorWorkspaceToolbarProps) {
  const { showToast } = useWuShowToast();
  const router = useRouter();
  const pathname = usePathname() ?? '';
  const activeTool = getActiveTool(pathname, surveyId);
  const footerBrand = useSurveyFooterBrand();
  const { sections, logicByQuestionKey, removeQuestions, clearShowHideLogic } =
    useSurveyWorkspaceSections();
  const [mode, setMode] = useState<PublishMode>('draft');
  const [licenseModalOpen, setLicenseModalOpen] = useState(false);
  const [licenseModalView, setLicenseModalView] =
    useState<PublishLicenseModalView>('conflicts');
  const [draftConfirmOpen, setDraftConfirmOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const surveyReviewing = usePhishingScanReviewing();
  const publishSendPaused = usePublishSendPaused();
  const requiresApproval = surveyHasApprovalTab(surveyId);

  /** Returns true when publish should abort (scan started or account locked). */
  const blockPhishingPublish = useCallback((): boolean => {
    if (publishSendPaused) {
      setLicenseModalOpen(false);
      showToast({ message: PHISHING_ACCOUNT_REVIEW_COPY, variant: 'error' });
      return true;
    }
    const survey = getSurveyById(surveyId);
    const surveyName = survey?.name ?? `Survey ${surveyId}`;
    setLicenseModalOpen(false);
    return runPublishRiskScan({
      sections,
      surveyId,
      surveyName,
      onComplete: (result) => {
        if (result.tier === 'low') return;
        showToast({ message: PHISHING_ACCOUNT_REVIEW_COPY, variant: 'error' });
      },
    });
  }, [publishSendPaused, sections, showToast, surveyId]);

  useEffect(() => {
    if (!requiresApproval) return;
    const applyStatus = (state: ReturnType<typeof readSurveyApprovalState>): void => {
      if (state.published) {
        setMode('publish');
        return;
      }
      if (state.status === 'pending') {
        setMode('review');
        return;
      }
      setMode('draft');
    };
    applyStatus(readSurveyApprovalState(surveyId));
    return subscribeSurveyApprovalState(surveyId, applyStatus);
  }, [requiresApproval, surveyId]);

  const licenseConflicts = useMemo(
    () =>
      collectSurveyLicenseConflicts(
        sections,
        getUserPlanLicense(footerBrand),
        logicByQuestionKey
      ),
    [sections, logicByQuestionKey, footerBrand]
  );

  const effectiveLicenseModalView: PublishLicenseModalView =
    licenseModalOpen &&
    licenseModalView === 'conflicts' &&
    licenseConflicts.length === 0
      ? 'publish-confirm'
      : licenseModalView;

  const handleLicenseModalOpenChange = useCallback((open: boolean) => {
    setLicenseModalOpen(open);
    if (!open) {
      setLicenseModalView('conflicts');
    }
  }, []);

  const handleConfirmPublish = useCallback(() => {
    if (blockPhishingPublish()) return;
    setMode('publish');
    setLicenseModalOpen(false);
    setLicenseModalView('conflicts');
    showToast({ message: 'Survey published', variant: 'success' });
  }, [blockPhishingPublish, showToast]);

  const handleDeleteLicensedQuestion = useCallback(
    (conflict: SurveyLicenseConflict) => {
      const target = { sectionId: conflict.sectionId, questionId: conflict.questionId };

      if (conflict.conflictKind === 'show-hide-logic') {
        clearShowHideLogic([target]);
        showToast({
          message: 'Show/Hide Options logic removed',
          variant: 'success',
        });
        return;
      }

      removeQuestions([target]);
      showToast({
        message: `${conflict.typeLabel} question deleted`,
        variant: 'success',
      });
    },
    [clearShowHideLogic, removeQuestions, showToast]
  );

  const handleUpgradeLicense = useCallback(() => {
    setLicenseModalOpen(false);
    showToast({ message: 'Upgrade options opened', variant: 'success' });
  }, [showToast]);

  const handleConfirmDraft = useCallback(() => {
    setMode('draft');
    if (requiresApproval) {
      const current = readSurveyApprovalState(surveyId);
      writeSurveyApprovalState(surveyId, {
        ...current,
        published: false,
        status: current.status === 'pending' ? 'not-submitted' : current.status,
        currentRequest: current.status === 'pending' ? null : current.currentRequest,
      });
    }
    showToast({ message: 'Switched to Draft', variant: 'success' });
  }, [requiresApproval, showToast, surveyId]);

  const handleSendForReview = useCallback(
    (reviewer: SurveyReviewer, ownerNotes: string) => {
      const surveyName = getSurveyById(surveyId)?.name ?? 'Survey';
      const request = {
        id: `req-${Date.now()}`,
        reviewerId: reviewer.id,
        reviewerName: reviewer.name,
        reviewerEmail: reviewer.email,
        notes: ownerNotes,
        submittedAt: new Date().toISOString(),
        submittedBy: SURVEY_APPROVAL_OWNER_NAME,
        dueDate: getPrototypeSurveyApprovalDueDate(),
        lastReminderSentAt: null as string | null,
      };
      const current = readSurveyApprovalState(surveyId);
      writeSurveyApprovalState(surveyId, {
        ...current,
        status: 'pending',
        published: false,
        currentRequest: request,
        reviewerFeedback: '',
        activity: [
          createApprovalActivity(
            'submitted',
            SURVEY_APPROVAL_OWNER_NAME,
            ownerNotes,
            reviewer.email
          ),
        ],
      });
      deliverReviewRequestEmail({
        surveyId,
        surveyName,
        requestId: request.id,
        recipientEmail: reviewer.email,
        requesterName: SURVEY_APPROVAL_OWNER_NAME,
        ownerNotes,
      });
      setMode('review');
      showToast({
        message: `Review request emailed to ${reviewer.email}`,
        variant: 'success',
      });
    },
    [showToast, surveyId]
  );

  function selectMode(next: PublishMode) {
    if (next === mode) return;

    if (next === 'publish') {
      if (requiresApproval) return;
      if (blockPhishingPublish()) return;

      if (isAiLensSurvey(surveyId)) {
        const summary = summarizeAiLensFindings(MOCK_AI_LENS_FINDINGS);
        if (summary.allOpen > 0 && !sessionStorage.getItem('ai-lens-publish-anyway')) {
          window.dispatchEvent(new Event('questionpro-ai-lens-open'));
          showToast({
            message:
              'Outstanding Survey Expert findings. Resolve them in Survey Expert, or choose Publish anyway.',
            variant: 'info',
          });
          return;
        }
        sessionStorage.removeItem('ai-lens-publish-anyway');
      }

      const conflicts = collectSurveyLicenseConflicts(
        sections,
        getUserPlanLicense(footerBrand),
        logicByQuestionKey
      );
      if (conflicts.length > 0) {
        setLicenseModalView('conflicts');
        setLicenseModalOpen(true);
        return;
      }

      setLicenseModalView('publish-confirm');
      setLicenseModalOpen(true);
      return;
    }

    if (next === 'review') {
      if (requiresApproval) {
        setReviewModalOpen(true);
        return;
      }
      setMode('review');
      showToast({ message: 'Survey marked for review', variant: 'success' });
      return;
    }

    setDraftConfirmOpen(true);
  }

  const handleToolClick = useCallback(
    (tool: SurveyWorkspaceTool, label: string) => {
      const href = getToolHref(tool, surveyId);
      if (href) {
        router.push(href);
        return;
      }
      showToast({ message: `${label} is not available in this prototype`, variant: 'info' });
    },
    [router, showToast, surveyId]
  );

  useEffect(() => {
    if (!isAiLensSurvey(surveyId)) return;
    const onPublishAnyway = () => {
      sessionStorage.setItem('ai-lens-publish-anyway', '1');
      const conflicts = collectSurveyLicenseConflicts(
        sections,
        getUserPlanLicense(footerBrand),
        logicByQuestionKey
      );
      if (conflicts.length > 0) {
        setLicenseModalView('conflicts');
        setLicenseModalOpen(true);
        return;
      }
      setLicenseModalView('publish-confirm');
      setLicenseModalOpen(true);
    };
    window.addEventListener('questionpro-ai-lens-publish-anyway', onPublishAnyway);
    return () =>
      window.removeEventListener('questionpro-ai-lens-publish-anyway', onPublishAnyway);
  }, [footerBrand, logicByQuestionKey, sections, surveyId]);

  const links = useMemo(
    () =>
      SURVEY_WORKSPACE_TOOLS.map((tool) => {
        const href = getToolHref(tool.id, surveyId);
        return {
          link: (
            <NavLink
              href={href ?? '#'}
              variant="secondary"
              active={activeTool === tool.id}
              onClick={(event) => {
                event.preventDefault();
                handleToolClick(tool.id, tool.label);
              }}
            >
              {tool.label}
            </NavLink>
          ),
          imgOrIcon:
            tool.id === 'advance-quotas' ? (
              <span className={styles.iconWithBadge}>
                <span className={tool.icon} aria-hidden />
                <span className={styles.newBadge}>New</span>
              </span>
            ) : (
              <span className={tool.icon} aria-hidden />
            ),
        };
      }),
    [activeTool, handleToolClick, surveyId]
  );

  const showAiLens = isAiLensSurvey(surveyId);

  const showPublishArea =
    activeTool !== 'advance-quotas' &&
    activeTool !== 'settings' &&
    activeTool !== 'media-library' &&
    activeTool !== 'design';
  const showDesignPreview = activeTool === 'design';
  const showMediaLibraryPreview = activeTool === 'media-library';

  const isPathSimulator = pathname === `/surveys/${surveyId}/path-simulator`;

  const pathSimulatorButton = (
    <WuTooltip content={PATH_SIMULATOR_TOOLTIP} position="bottom">
      <button
        type="button"
        className={`${styles.previewBtn} ${isPathSimulator ? styles.previewBtnActive : ''}`}
        aria-label={PATH_SIMULATOR_TOOLTIP}
        aria-pressed={isPathSimulator}
        onClick={() => {
          if (isPathSimulator) {
            router.push(`/surveys/${surveyId}`);
            return;
          }
          router.push(`/surveys/${surveyId}/path-simulator`);
        }}
      >
        <span className="wm-share" aria-hidden />
      </button>
    </WuTooltip>
  );

  const previewButton = (
    <WuTooltip
      content={surveyReviewing ? PHISHING_SCAN_TOOLTIP : 'Preview survey'}
      position="bottom"
    >
      <button
        type="button"
        className={`${styles.previewBtn} ${surveyReviewing ? styles.previewBtnReviewing : ''}`}
        aria-label={surveyReviewing ? PHISHING_SCAN_TOOLTIP : 'Preview survey'}
        aria-busy={surveyReviewing}
        disabled={surveyReviewing}
        onClick={() => {
          if (surveyReviewing) return;
          const surveyTitle = getSurveyById(surveyId)?.name ?? `Survey ${surveyId}`;
          openSurveyFullPreview(
            surveyId,
            buildSurveyFullPreviewSession({
              surveyId,
              surveyTitle,
              sections,
            })
          );
        }}
      >
        {surveyReviewing ? (
          <WuLoader variant="spinner" size="sm" color="#ffffff" aria-hidden />
        ) : (
          <span className="wm-visibility" aria-hidden />
        )}
      </button>
    </WuTooltip>
  );

  return (
    <>
      <WuSecondaryNavbar Links={links} className={styles.navbar}>
        {showPublishArea ? (
          <div className={styles.publishArea}>
            <SurveyWorkspaceToolIcons />
            {showAiLens ? (
              <WuTooltip content="Survey Expert" position="bottom">
                <button
                  type="button"
                  className={styles.reviewBtn}
                  aria-label="Survey Expert"
                  onClick={() =>
                    window.dispatchEvent(new Event('questionpro-ai-lens-open'))
                  }
                >
                  <span className={`wc-ai ${styles.reviewAiIcon}`} aria-hidden />
                  Survey Expert
                </button>
              </WuTooltip>
            ) : (
              <WuTooltip content={SURVEY_VERSION_TOOLTIP} position="bottom">
                <button
                  type="button"
                  className={styles.surveyVersionBtn}
                  aria-label={SURVEY_VERSION_TOOLTIP}
                  onClick={() => setVersionsOpen(true)}
                >
                  <span className="wm-history" aria-hidden />
                </button>
              </WuTooltip>
            )}
            <TestResponsesTrigger />
            <WuMenu
              align="end"
              side="bottom"
              sideOffset={6}
              className={styles.statusMenu}
              Trigger={
                <button
                  type="button"
                  className={`${styles.statusTrigger} ${statusTriggerClass(mode)} ${
                    surveyReviewing ? styles.previewBtnReviewing : ''
                  }`}
                  aria-label={
                    surveyReviewing
                      ? PHISHING_SCAN_TOOLTIP
                      : publishSendPaused
                        ? 'Publish (paused)'
                        : 'Survey status'
                  }
                  aria-busy={surveyReviewing}
                  disabled={surveyReviewing}
                >
                  {surveyReviewing ? (
                    <WuLoader variant="spinner" size="sm" color="#ffffff" aria-hidden />
                  ) : (
                    <span className={styles.statusDot} aria-hidden />
                  )}
                  <span className={styles.statusLabel}>
                    {surveyReviewing
                      ? 'Checking…'
                      : publishSendPaused
                        ? 'Publish (paused)'
                        : statusLabel(mode)}
                  </span>
                  <span className={`wm-arrow-drop-down ${styles.statusChevron}`} aria-hidden />
                </button>
              }
            >
              {STATUS_OPTIONS.map((option) => {
                const selected = mode === option.value;
                const publishLocked = option.value === 'publish' && requiresApproval;
                const phishingPaused = option.value === 'publish' && publishSendPaused;
                return (
                  <WuMenuItem
                    key={option.value}
                    className={`${styles.statusMenuItem} ${
                      selected ? styles.statusMenuItemSelected : ''
                    } ${publishLocked || phishingPaused ? styles.statusMenuItemLocked : ''}`}
                    onSelect={() => {
                      if (publishLocked) {
                        showToast({ message: APPROVAL_PUBLISH_TOOLTIP, variant: 'info' });
                        return;
                      }
                      if (phishingPaused) {
                        showToast({ message: PHISHING_ACCOUNT_REVIEW_COPY, variant: 'error' });
                        return;
                      }
                      selectMode(option.value);
                    }}
                  >
                    <span
                      className={`${styles.statusMenuDot} ${statusMenuDotClass(option.value)}`}
                      aria-hidden
                    />
                    <span className={styles.statusMenuCopy}>
                      <span className={styles.statusMenuTitle}>
                        {option.label}
                        {phishingPaused ? ' (paused)' : ''}
                        {selected ? (
                          <span className={`wm-check ${styles.statusMenuCheck}`} aria-hidden />
                        ) : null}
                      </span>
                      <span className={styles.statusMenuHint}>
                        {publishLocked
                          ? APPROVAL_PUBLISH_TOOLTIP
                          : phishingPaused
                            ? PHISHING_ACCOUNT_REVIEW_COPY
                            : option.description}
                      </span>
                    </span>
                  </WuMenuItem>
                );
              })}
            </WuMenu>
            {pathSimulatorButton}
            {previewButton}
          </div>
        ) : showMediaLibraryPreview ? (
          <div className={styles.publishArea}>{previewButton}</div>
        ) : showDesignPreview ? (
          <div className={styles.publishArea}>
            <TestResponsesTrigger />
            {pathSimulatorButton}
            {previewButton}
          </div>
        ) : null}
      </WuSecondaryNavbar>
      <PublishLicenseConflictModal
        open={licenseModalOpen}
        view={effectiveLicenseModalView}
        onOpenChange={handleLicenseModalOpenChange}
        conflicts={licenseConflicts}
        onDeleteQuestion={handleDeleteLicensedQuestion}
        onUpgradeLicense={handleUpgradeLicense}
        onConfirmPublish={handleConfirmPublish}
      />
      <ConfirmModal
        open={draftConfirmOpen}
        onOpenChange={setDraftConfirmOpen}
        title="Switch to draft"
        description="Would you like to switch your survey to draft? Please note that data collection will be paused when the survey is in draft mode."
        confirmLabel="Draft"
        onConfirm={handleConfirmDraft}
      />
      <SendSurveyForReviewModal
        open={reviewModalOpen}
        onOpenChange={setReviewModalOpen}
        onSubmit={handleSendForReview}
      />
      <SurveyVersionsModal
        open={versionsOpen}
        onOpenChange={setVersionsOpen}
        onPreview={(version: SurveyVersion) => {
          const surveyTitle = getSurveyById(surveyId)?.name ?? `Survey ${surveyId}`;
          openSurveyFullPreview(
            surveyId,
            buildSurveyFullPreviewSession({
              surveyId,
              surveyTitle,
              sections,
            })
          );
          showToast({
            message: `Previewing version from ${version.savedAt}`,
            variant: 'success',
          });
        }}
      />
    </>
  );
}
