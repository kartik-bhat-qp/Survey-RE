'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import { usePersistedState } from '@/hooks/usePersistedState';
import { getSurveyById } from '@/data/get-survey-by-id';
import {
  getSurveyDetail,
  resolveAddQuestionTypeId,
  type SurveyQuestion,
  type SurveySection,
} from '@/data/mock-survey-detail';
import {
  getSurveyEditorSectionsStorageKey,
  readPersistedSurveyEditorValue,
} from '@/data/survey-editor-persistence';
import {
  CUSTOM_INTEGRITY_CHECKS,
  DEFAULT_CUSTOM_INTEGRITY_SETTINGS,
  COHERENCE_EXCLUDED_TYPE_IDS,
  DEMO_COHERENCE_QUESTIONS,
  DEMO_MATRIX_QUESTIONS,
  DEMO_OPEN_END_QUESTIONS,
  MATRIX_QUESTION_TYPE_IDS,
  OPEN_END_QUESTION_TYPE_IDS,
  REDEM_ADD_RESPONDENT_URL,
  chosenIds,
  mergeIntegrityDemoQuestions,
  normalizeCustomIntegritySettings,
  surveyCustomIntegrityKey,
  type BelowPassAction,
  type CustomIntegrityCheckId,
  type CustomIntegritySettings as CustomIntegritySettingsState,
  type FailedCallAction,
} from '@/data/mock-custom-integrity';
import styles from './CustomIntegritySettings.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuMenu = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenu })),
  { ssr: false },
);
const WuMenuCheckboxItem = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuMenuCheckboxItem })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);
const WuToggle = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuToggle })),
  { ssr: false },
);

type PlatformOption = {
  value: 'redem' | 'dtect' | 'other';
  label: string;
  icon?: ReactNode;
};

const OPEN_END_TYPES = new Set<string>(OPEN_END_QUESTION_TYPE_IDS);
const MATRIX_TYPES = new Set<string>(MATRIX_QUESTION_TYPE_IDS);
const COHERENCE_EXCLUDED = new Set<string>(COHERENCE_EXCLUDED_TYPE_IDS);

function plainQuestionText(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sectionsForSurvey(surveyId: number): SurveySection[] {
  const survey = getSurveyById(surveyId);
  if (!survey) return [];
  const persisted = readPersistedSurveyEditorValue<SurveySection[]>(
    getSurveyEditorSectionsStorageKey(surveyId),
  );
  if (Array.isArray(persisted) && persisted.length > 0) return persisted;
  return getSurveyDetail(survey).sections;
}

function isOpenEnd(question: SurveyQuestion): boolean {
  const typeId = resolveAddQuestionTypeId(question);
  return typeId != null && OPEN_END_TYPES.has(typeId);
}

function isMatrixQuestion(question: SurveyQuestion): boolean {
  if (question.matrix?.rows && question.matrix.rows.length > 0) return true;
  const typeId = resolveAddQuestionTypeId(question);
  return typeId != null && MATRIX_TYPES.has(typeId);
}

function isCoherenceQuestion(question: SurveyQuestion): boolean {
  const typeId = resolveAddQuestionTypeId(question);
  if (typeId && COHERENCE_EXCLUDED.has(typeId)) return false;
  if (isOpenEnd(question)) return false;
  return (
    question.options.length > 0 ||
    Boolean(question.matrix?.rows?.length) ||
    Boolean(question.nps) ||
    Boolean(question.smileyRating) ||
    Boolean(question.thumbsUpDown)
  );
}

function mapQuestionItems(
  sections: SurveySection[],
  match: (question: SurveyQuestion) => boolean,
  metaFor?: (question: SurveyQuestion, blockTitle: string) => string,
) {
  return sections.flatMap((section) => {
    const blockTitle = section.title.trim() || 'Untitled block';
    return section.questions.filter(match).map((question) => ({
      id: question.id,
      code: question.code,
      text: plainQuestionText(question.text),
      blockTitle,
      meta: metaFor ? metaFor(question, blockTitle) : blockTitle,
    }));
  });
}

const PLATFORM_OPTIONS: PlatformOption[] = [
  { value: 'redem', label: 'ReDem' },
  {
    value: 'dtect',
    label: 'Dtect',
    icon: <span className={styles.comingSoon}>Coming soon</span>,
  },
];

type ActionOnScoreOption = {
  value: BelowPassAction;
  label: string;
  hint: string;
};

const ACTION_ON_SCORE_OPTIONS: ActionOnScoreOption[] = [
  {
    value: 'quality-fail',
    label: 'Quality terminate',
    hint: 'External sample leaves with status Quality terminate and the supplier’s quality-terminate link.',
  },
  {
    value: 'record-only',
    label: 'Record the score only',
    hint: 'Store the score with the response and do not route anyone out.',
  },
];

type FailedCallOption = {
  value: FailedCallAction;
  label: string;
  hint: string;
};

const FAILED_CALL_OPTIONS: FailedCallOption[] = [
  {
    value: 'pass-and-flag',
    label: 'Pass and flag as −999',
    hint: 'A bad request or timeout is not treated as a low score, so a good respondent is not screened out while the platform is down.',
  },
  {
    value: 'quality-fail',
    label: 'Quality terminate',
    hint: 'A missing score is treated as a fail.',
  },
];

export function CustomIntegritySettings({
  surveyId,
  surveyName,
}: {
  surveyId: number;
  surveyName: string;
}) {
  const { showToast } = useWuShowToast();
  const [stored, setStored] = usePersistedState(
    surveyCustomIntegrityKey(surveyId),
    DEFAULT_CUSTOM_INTEGRITY_SETTINGS,
  );
  const [draft, setDraft] = useState<CustomIntegritySettingsState>(DEFAULT_CUSTOM_INTEGRITY_SETTINGS);
  const [showKey, setShowKey] = useState(false);
  const [ready, setReady] = useState(false);
  const [platformMenuKey, setPlatformMenuKey] = useState(0);
  const [sections, setSections] = useState<SurveySection[]>([]);
  const [sectionsReady, setSectionsReady] = useState(false);

  useEffect(() => {
    setDraft(normalizeCustomIntegritySettings(stored));
    setReady(true);
  }, [stored, surveyId]);

  useEffect(() => {
    setSections(sectionsForSurvey(surveyId));
    setSectionsReady(true);
  }, [surveyId]);

  function patch(next: Partial<CustomIntegritySettingsState>) {
    setDraft((current) => ({ ...current, ...next }));
  }

  function toggleCheck(id: CustomIntegrityCheckId, checked: boolean) {
    setDraft((current) => {
      const checks = checked
        ? [...current.checks, id]
        : current.checks.filter((item) => item !== id);
      return { ...current, checks };
    });
  }

  const isRedem = draft.platform === 'redem';
  const platformLabel = isRedem ? 'ReDem' : draft.otherName.trim() || 'Custom platform';
  const platformOptions: PlatformOption[] =
    draft.platform === 'other'
      ? [
          ...PLATFORM_OPTIONS,
          { value: 'other', label: draft.otherName.trim() || 'Other security platform' },
        ]
      : PLATFORM_OPTIONS;
  const selectedPlatform =
    platformOptions.find((option) => option.value === draft.platform) ?? PLATFORM_OPTIONS[0];
  const selectedActionOnScore =
    ACTION_ON_SCORE_OPTIONS.find((option) => option.value === draft.belowPass) ??
    ACTION_ON_SCORE_OPTIONS[0];
  const selectedFailedCall =
    FAILED_CALL_OPTIONS.find((option) => option.value === draft.failedCall) ?? FAILED_CALL_OPTIONS[0];
  const blocks = sections.map((section) => ({
    id: section.id,
    title: section.title.trim() || 'Untitled block',
    questionCount: section.questions.length,
  }));
  const openEnds = mergeIntegrityDemoQuestions(
    mapQuestionItems(sections, isOpenEnd),
    DEMO_OPEN_END_QUESTIONS,
    (demo) => ({
      id: demo.id,
      code: demo.code,
      text: demo.text,
      blockTitle: 'Demo',
      meta: 'Demo',
    }),
  );
  const coherenceQuestions = mergeIntegrityDemoQuestions(
    mapQuestionItems(sections, isCoherenceQuestion),
    DEMO_COHERENCE_QUESTIONS,
    (demo) => ({
      id: demo.id,
      code: demo.code,
      text: demo.text,
      blockTitle: 'Demo',
      meta: 'Demo',
    }),
  );
  const matrixQuestions = mergeIntegrityDemoQuestions(
    mapQuestionItems(
      sections,
      isMatrixQuestion,
      (question, blockTitle) =>
        question.matrix?.rows?.length
          ? `${question.matrix.rows.length} rows · ${blockTitle}`
          : blockTitle,
    ),
    DEMO_MATRIX_QUESTIONS,
    (demo) => ({
      id: demo.id,
      code: demo.code,
      text: demo.text,
      blockTitle: 'Demo',
      meta: demo.meta ?? 'Demo',
    }),
  );
  const timingIds = chosenIds(
    draft.timingBlockIds,
    blocks.map((block) => block.id),
  );
  const openEndIds = chosenIds(
    draft.openEndQuestionIds,
    openEnds.map((question) => question.id),
  );
  const coherenceIds = chosenIds(
    draft.coherenceQuestionIds,
    coherenceQuestions.map((question) => question.id),
  );
  const matrixIds = chosenIds(
    draft.matrixQuestionIds,
    matrixQuestions.map((question) => question.id),
  );

  function save() {
    const next = normalizeCustomIntegritySettings(draft);
    if (next.platform === 'other' && !next.otherName.trim()) {
      showToast({ message: 'Enter a platform name.', variant: 'error' });
      return;
    }
    if (next.platform === 'other' && !next.otherEndpoint.trim()) {
      showToast({ message: 'Enter the platform endpoint.', variant: 'error' });
      return;
    }
    if (!next.apiKey.trim()) {
      showToast({ message: `Enter the ${platformLabel} API key.`, variant: 'error' });
      return;
    }
    if (next.checks.length === 0) {
      showToast({ message: 'Turn on at least one quality check.', variant: 'error' });
      return;
    }
    if (next.checks.includes('ts') && timingIds.length === 0) {
      showToast({
        message: blocks.length === 0
          ? 'This survey has no blocks to time.'
          : 'Select at least one block for section timing.',
        variant: 'error',
      });
      return;
    }
    if (next.checks.includes('oes') && openEndIds.length === 0) {
      showToast({
        message: openEnds.length === 0
          ? 'This survey has no open-ended questions to send.'
          : 'Select at least one open-ended question.',
        variant: 'error',
      });
      return;
    }
    if (next.checks.includes('chs') && coherenceIds.length === 0) {
      showToast({
        message: coherenceQuestions.length === 0
          ? 'This survey has no questions for coherence.'
          : 'Select at least one question for coherence.',
        variant: 'error',
      });
      return;
    }
    if (next.checks.includes('gqs') && matrixIds.length === 0) {
      showToast({
        message: matrixQuestions.length === 0
          ? 'This survey has no matrix questions to send.'
          : 'Select at least one matrix question.',
        variant: 'error',
      });
      return;
    }
    const saved = {
      ...next,
      timingBlockIds: next.checks.includes('ts') ? timingIds : next.timingBlockIds,
      openEndQuestionIds: next.checks.includes('oes') ? openEndIds : next.openEndQuestionIds,
      coherenceQuestionIds: next.checks.includes('chs') ? coherenceIds : next.coherenceQuestionIds,
      matrixQuestionIds: next.checks.includes('gqs') ? matrixIds : next.matrixQuestionIds,
    };
    setDraft(saved);
    setStored(saved);
    showToast({
      message: `${platformLabel} scoring saved for ${surveyName}.`,
      variant: 'success',
    });
  }

  function testConnection() {
    if (!draft.apiKey.trim()) {
      showToast({ message: `Enter the ${platformLabel} API key first.`, variant: 'error' });
      return;
    }
    if (!isRedem && !draft.otherEndpoint.trim()) {
      showToast({ message: 'Enter the platform endpoint first.', variant: 'error' });
      return;
    }
    showToast({
      message: `${platformLabel} accepted the key. Respondents will be scored at the end of the survey.`,
      variant: 'success',
    });
  }

  return (
    <div className={styles.stack}>
      <p className={styles.hint}>
        Score people taking {surveyName} with your own security platform account. The request is
        built at the end of the survey and the score is stored with the response.
      </p>

      <label className={`${styles.field} ${styles.platform}`}>
        <span>Platform</span>
        <WuSelect
          key={platformMenuKey}
          className={styles.platformSelect}
          data={platformOptions}
          accessorKey={{ value: 'value', label: 'label' }}
          value={selectedPlatform}
          variant="outlined"
          aria-label="Platform"
          maxContentWidth="18rem"
          onSelect={(item) => {
            const selected = (Array.isArray(item) ? item[0] : item) as PlatformOption | null;
            if (!selected || selected.value === draft.platform) return;
            if (selected.value === 'dtect') {
              queueMicrotask(() => {
                showToast({ message: 'Dtect is coming soon.', variant: 'info' });
                setPlatformMenuKey((current) => current + 1);
              });
              return;
            }
            const platform = selected.value;
            queueMicrotask(() => patch({ platform }));
          }}
        />
        <span className={styles.hint}>
          {isRedem
            ? 'The key stays with this survey.'
            : 'Send the same quality payload to an endpoint you provide.'}
        </span>
      </label>

      <div className={styles.fields}>
        {!isRedem ? (
          <>
            <label className={styles.field}>
              <span>Platform name</span>
              <input
                value={draft.otherName}
                onChange={(event) => patch({ otherName: event.target.value })}
                placeholder="Imperium, Research Defender…"
                autoComplete="off"
              />
            </label>
            <label className={styles.field}>
              <span>Endpoint</span>
              <input
                value={draft.otherEndpoint}
                onChange={(event) => patch({ otherEndpoint: event.target.value })}
                placeholder="https://api.example.com/respondents"
                autoComplete="off"
              />
            </label>
            <label className={styles.field}>
              <span>API key header</span>
              <input
                value={draft.otherHeader}
                onChange={(event) => patch({ otherHeader: event.target.value })}
                placeholder="api-key"
                autoComplete="off"
              />
            </label>
          </>
        ) : (
          <label className={styles.field}>
            <span>Endpoint</span>
            <input value={REDEM_ADD_RESPONDENT_URL} readOnly />
          </label>
        )}
        <label className={styles.field}>
          <span>{isRedem ? 'ReDem API key' : 'API key'}</span>
          <span className={styles.keyRow}>
            <input
              type={showKey ? 'text' : 'password'}
              value={draft.apiKey}
              onChange={(event) => patch({ apiKey: event.target.value })}
              placeholder={isRedem ? 'Your ReDem api-key' : 'Platform API key'}
              autoComplete="off"
            />
            <button type="button" className={styles.textButton} onClick={() => setShowKey((value) => !value)}>
              {showKey ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>
      </div>

      <section className={styles.checks} aria-label="Quality checks">
        <div className={styles.checksHead}>
          <h3>Quality checks</h3>
          <span className={styles.checksMark}>Sent to the platform</span>
        </div>
        <p className={styles.hint}>
          The connected account scores these with the response. Empty answers, short grids, and
          missing timings are left out so one blank does not reject the whole request.
        </p>
        <div className={styles.checkGrid}>
          {CUSTOM_INTEGRITY_CHECKS.map((check) => {
            const on = draft.checks.includes(check.id);
            const wide =
              on &&
              (check.id === 'ts' ||
                check.id === 'oes' ||
                check.id === 'chs' ||
                check.id === 'gqs');
            return (
              <div
                key={check.id}
                className={wide ? styles.checkCardWide : on ? styles.checkCardOn : styles.checkCard}
              >
                <span className={styles.code}>{check.code}</span>
                <span className={styles.copy}>
                  <strong>{check.label}</strong>
                  <span className={styles.hint}>{check.detail}</span>
                  {check.id === 'ts' && on && sectionsReady ? (
                    <span className={styles.selectionCount}>
                      {timingIds.length} of {blocks.length} blocks
                    </span>
                  ) : null}
                  {check.id === 'oes' && on && sectionsReady ? (
                    <span className={styles.selectionCount}>
                      {openEndIds.length} of {openEnds.length} questions
                    </span>
                  ) : null}
                  {check.id === 'chs' && on && sectionsReady ? (
                    <span className={styles.selectionCount}>
                      {coherenceIds.length} of {coherenceQuestions.length} questions
                    </span>
                  ) : null}
                  {check.id === 'gqs' && on && sectionsReady ? (
                    <span className={styles.selectionCount}>
                      {matrixIds.length} of {matrixQuestions.length} questions
                    </span>
                  ) : null}
                </span>
                <WuToggle
                  checked={on}
                  onChange={(checked) => toggleCheck(check.id, checked)}
                  aria-label={check.label}
                />
                {check.id === 'ts' && on ? (
                  <MultiIdSelect
                    legend="Blocks"
                    empty={
                      sectionsReady
                        ? 'This survey has no blocks.'
                        : 'Loading blocks…'
                    }
                    items={blocks.map((block) => ({
                      value: block.id,
                      label: `${block.title} (${block.questionCount} ${block.questionCount === 1 ? 'question' : 'questions'})`,
                    }))}
                    selected={timingIds}
                    ariaLabel="Blocks"
                    onChange={(ids) => patch({ timingBlockIds: ids })}
                  />
                ) : null}
                {check.id === 'oes' && on ? (
                  <>
                    <MultiIdSelect
                      legend="Questions"
                      empty={
                        sectionsReady
                          ? 'This survey has no open-ended questions.'
                          : 'Loading questions…'
                      }
                      items={openEnds.map((question) => ({
                        value: question.id,
                        label: `${question.code} ${question.text}`,
                      }))}
                      selected={openEndIds}
                      ariaLabel="Open-ended questions"
                      onChange={(ids) => patch({ openEndQuestionIds: ids })}
                    />
                    <div className={styles.oes}>
                      <div className={styles.row}>
                        <span className={styles.copy}>
                          <strong>Duplicate detection</strong>
                        </span>
                        <WuToggle
                          checked={draft.duplicateDetection}
                          onChange={(checked) => patch({ duplicateDetection: checked })}
                          aria-label="Duplicate detection"
                        />
                      </div>
                    </div>
                  </>
                ) : null}
                {check.id === 'chs' && on ? (
                  <MultiIdSelect
                    legend="Questions"
                    empty={
                      sectionsReady
                        ? 'This survey has no questions for coherence.'
                        : 'Loading questions…'
                    }
                    items={coherenceQuestions.map((question) => ({
                      value: question.id,
                      label: `${question.code} ${question.text}`,
                    }))}
                    selected={coherenceIds}
                    ariaLabel="Coherence questions"
                    onChange={(ids) => patch({ coherenceQuestionIds: ids })}
                  />
                ) : null}
                {check.id === 'gqs' && on ? (
                  <MultiIdSelect
                    legend="Questions"
                    empty={
                      sectionsReady
                        ? 'This survey has no matrix questions.'
                        : 'Loading questions…'
                    }
                    items={matrixQuestions.map((question) => ({
                      value: question.id,
                      label: `${question.code} ${question.text} (${question.meta})`,
                    }))}
                    selected={matrixIds}
                    ariaLabel="Matrix questions"
                    onChange={(ids) => patch({ matrixQuestionIds: ids })}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      <label className={`${styles.field} ${styles.platform}`}>
        <span>Action on score</span>
        <WuSelect
          className={styles.platformSelect}
          data={ACTION_ON_SCORE_OPTIONS}
          accessorKey={{ value: 'value', label: 'label' }}
          value={selectedActionOnScore}
          variant="outlined"
          aria-label="Action on score"
          maxContentWidth="22rem"
          onSelect={(item) => {
            const selected = (Array.isArray(item) ? item[0] : item) as ActionOnScoreOption | null;
            if (!selected || selected.value === draft.belowPass) return;
            queueMicrotask(() => patch({ belowPass: selected.value }));
          }}
        />
        <span className={styles.hint}>{selectedActionOnScore.hint}</span>
      </label>

      {draft.belowPass === 'quality-fail' ? (
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Terminate if lower than or equal to</span>
            <input
              type="number"
              min={0}
              max={100}
              value={draft.passMark}
              onChange={(event) => patch({ passMark: Number(event.target.value) })}
            />
            <span className={styles.hint}>
              A score of {Number.isFinite(draft.passMark) ? draft.passMark : 60} or below terminates. A score of
              −999 means that check could not be evaluated.
            </span>
          </label>
        </div>
      ) : null}

      <label className={`${styles.field} ${styles.platform}`}>
        <span>When the call fails or times out</span>
        <WuSelect
          className={styles.platformSelect}
          data={FAILED_CALL_OPTIONS}
          accessorKey={{ value: 'value', label: 'label' }}
          value={selectedFailedCall}
          variant="outlined"
          aria-label="When the call fails or times out"
          maxContentWidth="22rem"
          onSelect={(item) => {
            const selected = (Array.isArray(item) ? item[0] : item) as FailedCallOption | null;
            if (!selected || selected.value === draft.failedCall) return;
            queueMicrotask(() => patch({ failedCall: selected.value }));
          }}
        />
        <span className={styles.hint}>{selectedFailedCall.hint}</span>
      </label>

      <div className={styles.actions}>
        <WuButton type="button" variant="secondary" onClick={testConnection} disabled={!ready}>
          Test connection
        </WuButton>
        <WuButton type="button" onClick={save} disabled={!ready}>
          Save
        </WuButton>
      </div>
    </div>
  );
}

type SelectItem = { value: string; label: string };

function MultiIdSelect({
  legend,
  empty,
  items,
  selected,
  ariaLabel,
  onChange,
}: {
  legend: string;
  empty: string;
  items: SelectItem[];
  selected: string[];
  ariaLabel: string;
  onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const filtered = query
    ? items.filter((item) => item.label.toLowerCase().includes(query))
    : items;
  const selectedSet = new Set(selected);
  const selectedLabels = items
    .filter((item) => selectedSet.has(item.value))
    .map((item) => item.label);
  const triggerLabel =
    selectedLabels.length === 0
      ? `Select ${legend.toLowerCase()}`
      : selectedLabels.length === 1
        ? selectedLabels[0]
        : `${selectedLabels.length} selected`;

  function toggle(id: string) {
    if (selectedSet.has(id)) onChange(selected.filter((item) => item !== id));
    else onChange([...selected, id]);
  }

  function selectAllFiltered() {
    onChange(Array.from(new Set([...selected, ...filtered.map((item) => item.value)])));
  }

  function deselectAllFiltered() {
    if (!query) {
      onChange([]);
      return;
    }
    const filteredValues = new Set(filtered.map((item) => item.value));
    onChange(selected.filter((id) => !filteredValues.has(id)));
  }

  return (
    <div className={styles.picker}>
      <div className={`${styles.field} ${styles.pickerField}`}>
        <span>{legend}</span>
        {items.length === 0 ? (
          <p className={styles.hint}>{empty}</p>
        ) : (
          <WuMenu
            align="start"
            slots={{
              popup: {
                width: '22rem',
                maxWidth: '22rem',
                maxHeight: '16rem',
                overflowX: 'hidden',
              },
            }}
            Trigger={
              <button
                type="button"
                className={styles.menuTrigger}
                aria-label={ariaLabel}
                title={selectedLabels.length > 0 ? selectedLabels.join(', ') : undefined}
              >
                <span className={styles.menuTriggerLabel}>{triggerLabel}</span>
                <span className={`wm-keyboard-arrow-down ${styles.menuCaret}`} aria-hidden />
              </button>
            }
          >
            {items.length > 5 ? (
              <>
                <div
                  className={styles.menuSearchRow}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => event.stopPropagation()}
                >
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => event.stopPropagation()}
                    placeholder="Search"
                    aria-label={`Search ${legend.toLowerCase()}`}
                    className={styles.menuSearchInput}
                  />
                </div>
                <div
                  className={styles.menuActions}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={filtered.length === 0}
                    onClick={selectAllFiltered}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={selected.length === 0}
                    onClick={deselectAllFiltered}
                  >
                    Deselect all
                  </button>
                </div>
              </>
            ) : null}
            {filtered.length === 0 ? (
              <p className={styles.menuEmpty}>No matches</p>
            ) : (
              filtered.map((item) => (
                <WuMenuCheckboxItem
                  key={item.value}
                  checked={selectedSet.has(item.value)}
                  onSelect={() => toggle(item.value)}
                  preventCloseOnSelect
                >
                  <TruncatedHoverLabel text={item.label} />
                </WuMenuCheckboxItem>
              ))
            )}
          </WuMenu>
        )}
      </div>
    </div>
  );
}

const TRUNCATED_HOVER_DELAY_MS = 3000;

function TruncatedHoverLabel({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const wrapRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [tooltip, setTooltip] = useState<{ top: number; left: number; width: number } | null>(
    null,
  );

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      setTruncated(el.scrollWidth > el.clientWidth + 1);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function clearHoverTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function showTooltip() {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const width = Math.min(320, Math.max(rect.width, 200));
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setTooltip({
      top: Math.max(8, rect.top - 6),
      left,
      width,
    });
  }

  function handleMouseEnter() {
    if (!truncated) return;
    clearHoverTimer();
    timerRef.current = setTimeout(showTooltip, TRUNCATED_HOVER_DELAY_MS);
  }

  function handleMouseLeave() {
    clearHoverTimer();
    setTooltip(null);
  }

  return (
    <span
      ref={wrapRef}
      className={styles.menuItemLabelWrap}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span ref={ref} className={styles.menuItemLabel}>
        {text}
      </span>
      {tooltip
        ? createPortal(
            <span
              className={styles.menuItemTooltip}
              role="tooltip"
              style={{
                top: tooltip.top,
                left: tooltip.left,
                width: tooltip.width,
                transform: 'translateY(-100%)',
              }}
            >
              {text}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
