'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { DesignColorPicker } from '@/components/dashboards/DesignColorPicker';
import {
  SURVEY_DESIGN_FONT_FAMILY_OPTIONS,
  SURVEY_DESIGN_FONT_WEIGHT_OPTIONS,
  SURVEY_DESIGN_PRESET_OPTIONS,
  type SurveyDesignCustomizeSettings,
  type SurveyDesignFontFamily,
  type SurveyDesignFontWeight,
  type SurveyDesignPresetId,
  type SurveyDesignTypographyStyle,
} from '@/data/mock-survey-design';
import styles from './SurveyDesignDashboard.module.css';

const WuSelect = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuSelect })),
  { ssr: false }
);

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`${styles.toggleSwitch} ${checked ? styles.toggleSwitchOn : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.toggleKnob} />
    </button>
  );
}

function ColorFieldRow({
  label,
  value,
  onChange,
  trailing,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
  trailing?: ReactNode;
}) {
  return (
    <div className={styles.customizeRow}>
      <span className={styles.customizeRowLabel}>{label}</span>
      <div className={styles.customizeRowControls}>
        <DesignColorPicker value={value} label={label} onChange={onChange} />
        {trailing}
      </div>
    </div>
  );
}

function TypographyRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SurveyDesignTypographyStyle;
  onChange: (next: SurveyDesignTypographyStyle) => void;
}) {
  const weightOption =
    SURVEY_DESIGN_FONT_WEIGHT_OPTIONS.find((option) => option.value === value.weight) ??
    SURVEY_DESIGN_FONT_WEIGHT_OPTIONS[0];

  return (
    <div className={styles.typographyRow}>
      <span className={styles.customizeRowLabel}>{label}</span>
      <div className={styles.typographyControls}>
        <DesignColorPicker
          value={value.color}
          label={`${label} color`}
          onChange={(color) => onChange({ ...value, color })}
        />
        <div className={styles.weightSelect}>
          <WuSelect
            data={[...SURVEY_DESIGN_FONT_WEIGHT_OPTIONS]}
            accessorKey={{ value: 'value', label: 'label' }}
            value={weightOption}
            onSelect={(item) => {
              const selected = item as { value: SurveyDesignFontWeight } | null;
              if (!selected) return;
              onChange({ ...value, weight: selected.value });
            }}
            variant="outlined"
            aria-label={`${label} font weight`}
          />
        </div>
        <div className={styles.sizeField}>
          <input
            type="number"
            min={8}
            max={96}
            className={styles.sizeInput}
            value={value.sizePx}
            aria-label={`${label} font size`}
            onChange={(event) => {
              const next = Number(event.target.value);
              if (!Number.isFinite(next)) return;
              onChange({ ...value, sizePx: next });
            }}
          />
          <span className={styles.sizeUnit}>px</span>
        </div>
      </div>
    </div>
  );
}

interface SurveyDesignCustomizePanelProps {
  value: SurveyDesignCustomizeSettings;
  onChange: (partial: Partial<SurveyDesignCustomizeSettings>) => void;
  onOpenCssHelp?: () => void;
  onOpenPresetTools?: () => void;
}

export function SurveyDesignCustomizePanel({
  value,
  onChange,
  onOpenCssHelp,
  onOpenPresetTools,
}: SurveyDesignCustomizePanelProps) {
  const presetOption =
    SURVEY_DESIGN_PRESET_OPTIONS.find((option) => option.value === value.presetId) ??
    SURVEY_DESIGN_PRESET_OPTIONS[0];
  const fontFamilyOption =
    SURVEY_DESIGN_FONT_FAMILY_OPTIONS.find((option) => option.value === value.fontFamily) ??
    SURVEY_DESIGN_FONT_FAMILY_OPTIONS[0];

  return (
    <div className={styles.customizePanel}>
      <div className={styles.customizeCard}>
        <div className={styles.customizeRow}>
          <div className={styles.presetSelect}>
            <WuSelect
              data={[...SURVEY_DESIGN_PRESET_OPTIONS]}
              accessorKey={{ value: 'value', label: 'label' }}
              value={presetOption}
              onSelect={(item) => {
                const selected = item as { value: SurveyDesignPresetId } | null;
                if (!selected) return;
                onChange({ presetId: selected.value });
              }}
              variant="outlined"
              aria-label="Survey customize preset"
            />
          </div>
          <div className={styles.presetActions}>
            <button
              type="button"
              className={styles.iconActionBtn}
              aria-label="Customize tools"
              onClick={onOpenPresetTools}
            >
              <span className="wm-tune" aria-hidden />
            </button>
            <button
              type="button"
              className={styles.iconActionBtn}
              aria-label="Customize help"
              onClick={onOpenCssHelp}
            >
              <span className="wm-help-outline" aria-hidden />
            </button>
            <ToggleSwitch
              checked={value.customCssEnabled}
              onChange={(checked) => onChange({ customCssEnabled: checked })}
              label="Custom CSS"
            />
          </div>
        </div>

        {value.customCssEnabled ? (
          <label className={styles.cssEditor}>
            <span className={styles.customizeRowLabel}>Custom CSS</span>
            <textarea
              className={styles.cssTextarea}
              rows={6}
              value={value.customCss}
              placeholder=".survey-card { /* your styles */ }"
              onChange={(event) => onChange({ customCss: event.target.value })}
            />
          </label>
        ) : null}

        <ColorFieldRow
          label="Theme Color"
          value={value.themeColor}
          onChange={(themeColor) => onChange({ themeColor })}
        />
        <ColorFieldRow
          label="Logo Background"
          value={value.logoBackground}
          onChange={(logoBackground) => onChange({ logoBackground })}
        />
        <ColorFieldRow
          label="Title Background"
          value={value.titleBackground}
          onChange={(titleBackground) => onChange({ titleBackground })}
        />
        <ColorFieldRow
          label="Survey Background"
          value={value.surveyBackground}
          onChange={(surveyBackground) => onChange({ surveyBackground })}
          trailing={
            <button
              type="button"
              className={styles.textLinkBtn}
              onClick={() =>
                onChange({
                  surveyBackgroundImage: value.surveyBackgroundImage
                    ? undefined
                    : '/images/questionpro-mark.png',
                })
              }
            >
              Use image
            </button>
          }
        />
        <ColorFieldRow
          label="Content Area"
          value={value.contentArea}
          onChange={(contentArea) => onChange({ contentArea })}
        />
        <ColorFieldRow
          label="Answer hover"
          value={value.answerHover}
          onChange={(answerHover) => onChange({ answerHover })}
        />
        <ColorFieldRow
          label="Submit Button"
          value={value.submitButton}
          onChange={(submitButton) => onChange({ submitButton })}
        />
        <ColorFieldRow
          label="Progress Bar"
          value={value.progressBar}
          onChange={(progressBar) => onChange({ progressBar })}
        />

        <div className={styles.customizeRow}>
          <span className={styles.customizeRowLabel}>Font Family</span>
          <div className={styles.fontFamilySelect}>
            <WuSelect
              data={[...SURVEY_DESIGN_FONT_FAMILY_OPTIONS]}
              accessorKey={{ value: 'value', label: 'label' }}
              value={fontFamilyOption}
              onSelect={(item) => {
                const selected = item as { value: SurveyDesignFontFamily } | null;
                if (!selected) return;
                onChange({ fontFamily: selected.value });
              }}
              variant="outlined"
              aria-label="Font family"
            />
          </div>
        </div>

        <TypographyRow
          label="Title"
          value={value.title}
          onChange={(title) => onChange({ title })}
        />
        <TypographyRow
          label="Question"
          value={value.question}
          onChange={(question) => onChange({ question })}
        />
        <TypographyRow
          label="Answer"
          value={value.answer}
          onChange={(answer) => onChange({ answer })}
        />
        <TypographyRow
          label="Button Text"
          value={value.buttonText}
          onChange={(buttonText) => onChange({ buttonText })}
        />
        <TypographyRow
          label="Validation Message"
          value={value.validationMessage}
          onChange={(validationMessage) => onChange({ validationMessage })}
        />
      </div>
    </div>
  );
}
