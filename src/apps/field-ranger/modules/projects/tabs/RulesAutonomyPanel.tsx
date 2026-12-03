'use client';

import dynamic from 'next/dynamic';
import type { Dispatch, SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';

import type { Project, QcAutonomy, QcConfig } from '@field-ranger/types/models';

import styles from './RulesAutonomyPanel.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false },
);
const WuCheckbox = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCheckbox })),
  { ssr: false },
);
const WuInput = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuInput })),
  { ssr: false },
);
const WuSlider = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSlider })),
  { ssr: false },
);
const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false },
);

const AUTONOMY_OPTIONS: { value: QcAutonomy; title: string; description: string }[] = [
  {
    value: 'SHADOW',
    title: 'Shadow',
    description:
      'The agent checks and calls, but changes nothing. Every verdict waits for you.',
  },
  {
    value: 'ASSIST',
    title: 'Assist',
    description:
      'The agent approves on its own when it is confident. Rejections and re-verifies always wait for you.',
  },
  {
    value: 'AUTOPILOT',
    title: 'Autopilot',
    description:
      'The agent approves and rejects on its own when it is confident, and asks you when it is not.',
  },
];

const PHONE_OPTIONS = [
  { value: 'AUTO', label: 'Auto-detect phone question' },
  { value: 'MANUAL', label: 'Choose a question later' },
];

const EMAIL_OPTIONS = [
  { value: 'AUTO', label: 'Auto-detect email question' },
  { value: 'MANUAL', label: 'Choose a question later' },
  { value: 'NONE', label: 'Do not use email' },
];

interface RulesAutonomyPanelProps {
  project: Project;
  rules: QcConfig;
  setRules: Dispatch<SetStateAction<QcConfig>>;
  canEdit: boolean;
  onReset: () => void;
  onSave: () => void;
}

export function RulesAutonomyPanel({
  project,
  rules,
  setRules,
  canEdit,
  onReset,
  onSave,
}: RulesAutonomyPanelProps) {
  const navigate = useNavigate();
  const { showToast } = useWuShowToast();
  const locationCount = project.locationIds.length;

  const phoneValue =
    PHONE_OPTIONS.find((o) => o.value === rules.phoneQuestionMode) ?? PHONE_OPTIONS[0];
  const emailValue =
    EMAIL_OPTIONS.find((o) => o.value === rules.emailQuestionMode) ?? EMAIL_OPTIONS[0];

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarCopy}>
          <h3 className={styles.toolbarTitle}>Rules & autonomy</h3>
          <p className={styles.toolbarHint}>
            Decide what the agent looks for and how much it may do on its own.
          </p>
        </div>
        <div className={styles.toolbarActions}>
          <div className={styles.enabledReadonly}>
            <WuCheckbox checked={rules.enabled} readonly Label="AI quality control on" />
          </div>
          {canEdit ? (
            <>
              <WuButton variant="outline" onClick={onReset}>
                Reset
              </WuButton>
              <WuButton variant="primary" onClick={onSave}>
                Save rules
              </WuButton>
            </>
          ) : (
            <p className={styles.readonlyNote}>Read only. A manager sets these rules.</p>
          )}
        </div>
      </div>

      <section className={styles.card}>
        <div className={styles.autonomyGrid}>
          {AUTONOMY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={!canEdit}
              className={`${styles.autonomyCard} ${
                rules.autonomy === option.value ? styles.autonomyCardActive : ''
              }`}
              onClick={() => setRules((r) => ({ ...r, autonomy: option.value }))}
            >
              <span className={styles.autonomyName}>{option.title}</span>
              <p className={styles.autonomyDesc}>{option.description}</p>
            </button>
          ))}
        </div>

        <p className={styles.sliderLabel}>
          Ask me when the agent is less than <strong>{rules.escalationThreshold}%</strong> sure
        </p>
        <WuSlider
          min={50}
          max={95}
          step={1}
          value={rules.escalationThreshold}
          disabled={!canEdit}
          onValueChange={(value) =>
            setRules((r) => ({
              ...r,
              escalationThreshold: typeof value === 'number' ? value : r.escalationThreshold,
            }))
          }
        />
        <div className={styles.sliderEnds}>
          <span>50% · asks rarely</span>
          <span>95% · asks often</span>
        </div>
      </section>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <h4 className={styles.cardTitle}>Speeding</h4>
          <div className={styles.checkRow}>
            <WuCheckbox
              checked={rules.speedingEnabled}
              disabled={!canEdit}
              onChange={(checked) => setRules((r) => ({ ...r, speedingEnabled: checked }))}
            />
            <div className={styles.checkBody}>
              <div className={styles.checkLabel}>Flag interviews that were too fast</div>
            </div>
          </div>
          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Flag below</span>
              <div className={styles.inlineField}>
                <WuInput
                  className={styles.inlineInput}
                  variant="outlined"
                  type="number"
                  disabled={!canEdit || !rules.speedingEnabled}
                  value={String(rules.speedingBelowPercent)}
                  onChange={(e) =>
                    setRules((r) => ({
                      ...r,
                      speedingBelowPercent: Number(e.target.value) || 0,
                    }))
                  }
                />
                <span className={styles.fieldHint}>% of the expected time</span>
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Expected time</span>
              <div className={styles.inlineField}>
                <WuInput variant="outlined" value="Median" readonly disabled />
                <span className={styles.fieldHint}>seconds</span>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <h4 className={styles.cardTitle}>AI answer review</h4>
          <div className={styles.checkRow}>
            <WuCheckbox
              checked={rules.aiAnswerReviewEnabled}
              disabled={!canEdit}
              onChange={(checked) =>
                setRules((r) => ({ ...r, aiAnswerReviewEnabled: checked }))
              }
            />
            <div className={styles.checkBody}>
              <div className={styles.checkLabel}>Have the AI review every answer</div>
              <p className={styles.checkDesc}>
                Flags grids answered with the same option on every row, junk or off-topic typed
                answers, and answers that contradict each other.
              </p>
              <p className={styles.checkMuted}>
                No setup needed: the AI reads the whole response and works out which questions are
                grids or open text.
              </p>
            </div>
          </div>
        </section>
      </div>

      <section className={styles.card}>
        <h4 className={styles.cardTitle}>Interview location</h4>
        <div className={styles.checkRow}>
          <WuCheckbox
            checked={rules.locationFlagEnabled}
            disabled={!canEdit}
            onChange={(checked) => setRules((r) => ({ ...r, locationFlagEnabled: checked }))}
          />
          <div className={styles.checkBody}>
            <div className={styles.checkLabel}>
              Flag interviews recorded outside the assigned locations
            </div>
            <p className={styles.checkDesc}>
              Uses the phone&apos;s GPS captured with each response. An interview with no GPS
              (location turned off or denied) is flagged too.
            </p>
            <p className={styles.checkMuted}>
              {locationCount} location{locationCount === 1 ? '' : 's'} set.{' '}
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => navigate(`/projects/${project.id}/settings`)}
              >
                Change them in Settings
              </button>
              .
            </p>
          </div>
        </div>
      </section>

      <section className={styles.card}>
        <h4 className={styles.cardTitle}>Respondent contact</h4>
        <p className={styles.checkDesc}>
          A flagged response is called on the phone number the respondent gives in the survey. With
          no number to call, the response is flagged &apos;No contact to verify&apos; (medium).
        </p>
        <div className={styles.fieldRow}>
          <div className={`${styles.field} ${styles.fieldGrow}`}>
            <span className={styles.fieldLabel}>Phone number question</span>
            <div className={styles.selectWrap}>
              <WuSelect
                data={PHONE_OPTIONS}
                accessorKey={{ value: 'value', label: 'label' }}
                value={phoneValue}
                disabled={!canEdit}
                onSelect={(option) => {
                  if (
                    option &&
                    typeof option === 'object' &&
                    !Array.isArray(option) &&
                    'value' in option
                  ) {
                    setRules((r) => ({
                      ...r,
                      phoneQuestionMode: (option as { value: 'AUTO' | 'MANUAL' }).value,
                    }));
                  }
                }}
                placeholder="Auto-detect phone question"
              />
            </div>
          </div>
          <div className={`${styles.field} ${styles.fieldGrow}`}>
            <span className={styles.fieldLabel}>Email question (optional)</span>
            <div className={styles.selectWrap}>
              <WuSelect
                data={EMAIL_OPTIONS}
                accessorKey={{ value: 'value', label: 'label' }}
                value={emailValue}
                disabled={!canEdit}
                onSelect={(option) => {
                  if (
                    option &&
                    typeof option === 'object' &&
                    !Array.isArray(option) &&
                    'value' in option
                  ) {
                    setRules((r) => ({
                      ...r,
                      emailQuestionMode: (option as {
                        value: 'AUTO' | 'MANUAL' | 'NONE';
                      }).value,
                    }));
                  }
                }}
                placeholder="Auto-detect email question"
              />
            </div>
          </div>
        </div>
      </section>

      <section className={styles.card}>
        <div className={styles.cardTitleRow}>
          <h4 className={styles.cardTitle}>Screening</h4>
          <WuButton
            variant="outline"
            disabled={!canEdit}
            onClick={() =>
              showToast({
                message: 'Screening rule builder coming soon in this prototype.',
                variant: 'info',
              })
            }
          >
            + Add a screening rule
          </WuButton>
        </div>
        {rules.screeningRules.length === 0 ? (
          <p className={styles.emptyScreening}>
            No screening rules. Add one to flag respondents who should not have qualified.
          </p>
        ) : (
          <ul>
            {rules.screeningRules.map((rule) => (
              <li key={rule.id}>{rule.label}</li>
            ))}
          </ul>
        )}
      </section>

      <div className={styles.grid2}>
        <section className={styles.card}>
          <h4 className={styles.cardTitle}>Other checks</h4>
          <div className={styles.checkRow}>
            <WuCheckbox
              checked={rules.questionproSignalsEnabled}
              disabled={!canEdit}
              onChange={(checked) =>
                setRules((r) => ({ ...r, questionproSignalsEnabled: checked }))
              }
            />
            <div className={styles.checkBody}>
              <div className={styles.checkLabel}>Use QuestionPro&apos;s own quality signals</div>
            </div>
          </div>
          <div className={styles.spotRow}>
            <span>Also spot-check unflagged responses</span>
            <WuInput
              className={styles.inlineInput}
              variant="outlined"
              type="number"
              disabled={!canEdit}
              value={String(rules.spotCheckPercent)}
              onChange={(e) =>
                setRules((r) => ({
                  ...r,
                  spotCheckPercent: Number(e.target.value) || 0,
                }))
              }
            />
            <span className={styles.fieldHint}>
              % of
              <br />
              them
            </span>
          </div>
        </section>

        <section className={styles.card}>
          <h4 className={styles.cardTitle}>Call-back</h4>
          <div className={styles.checkRow}>
            <WuCheckbox
              checked={rules.callbackEnabled}
              disabled={!canEdit}
              onChange={(checked) => setRules((r) => ({ ...r, callbackEnabled: checked }))}
            />
            <div className={styles.checkBody}>
              <div className={styles.checkLabel}>
                Call respondents back when a response is flagged
              </div>
            </div>
          </div>

          <div className={styles.field} style={{ marginTop: 8 }}>
            <span className={styles.fieldLabel}>Agency name the agent introduces itself with</span>
            <WuInput
              className={styles.inlineInputWide}
              variant="outlined"
              disabled={!canEdit || !rules.callbackEnabled}
              value={rules.agencyName}
              onChange={(e) => setRules((r) => ({ ...r, agencyName: e.target.value }))}
            />
          </div>

          <div className={styles.field} style={{ marginTop: 12 }}>
            <span className={styles.fieldLabel}>Demo phone number</span>
            <WuInput
              className={styles.inlineInputWide}
              variant="outlined"
              disabled={!canEdit || !rules.callbackEnabled}
              value={rules.demoPhoneNumber}
              onChange={(e) => setRules((r) => ({ ...r, demoPhoneNumber: e.target.value }))}
            />
            <span className={styles.fieldHint}>
              Used in demo mode. Include a country code (for example +91…).
            </span>
          </div>

          <div className={styles.fieldRow}>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Ring for</span>
              <div className={styles.inlineField}>
                <WuInput
                  className={styles.inlineInput}
                  variant="outlined"
                  type="number"
                  disabled={!canEdit || !rules.callbackEnabled}
                  value={String(rules.ringSeconds)}
                  onChange={(e) =>
                    setRules((r) => ({ ...r, ringSeconds: Number(e.target.value) || 0 }))
                  }
                />
                <span className={styles.fieldHint}>seconds</span>
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.fieldLabel}>Call lasts at most</span>
              <div className={styles.inlineField}>
                <WuInput
                  className={styles.inlineInput}
                  variant="outlined"
                  type="number"
                  disabled={!canEdit || !rules.callbackEnabled}
                  value={String(rules.maxCallSeconds)}
                  onChange={(e) =>
                    setRules((r) => ({ ...r, maxCallSeconds: Number(e.target.value) || 0 }))
                  }
                />
                <span className={styles.fieldHint}>seconds</span>
              </div>
            </div>
          </div>

          <div className={styles.field} style={{ marginTop: 12 }}>
            <span className={styles.fieldLabel}>Also re-ask survey questions</span>
            <div className={styles.inlineField}>
              <WuInput
                className={styles.inlineInput}
                variant="outlined"
                type="number"
                disabled={!canEdit || !rules.callbackEnabled}
                value={String(rules.reaskQuestionCount)}
                onChange={(e) =>
                  setRules((r) => ({
                    ...r,
                    reaskQuestionCount: Number(e.target.value) || 0,
                  }))
                }
              />
              <span className={styles.fieldHint}>picked at random (0–4)</span>
            </div>
            <p className={styles.checkMuted}>
              The AI asks the respondent these again at the end of the call and checks the answers
              match what the survey recorded. The response itself is never changed.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
