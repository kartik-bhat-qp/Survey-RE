'use client';

import type { CSSProperties } from 'react';
import {
  SURVEY_DESIGN_PREVIEW,
  SURVEY_DESIGN_PREVIEW_RETRO,
  getSurveyDesignFontFamily,
  getSurveyDesignFontWeight,
  getSurveyDesignTheme,
  getSurveyDesignThemeContrast,
  type SurveyDesignCustomizeSettings,
  type SurveyDesignBehaviorSettings,
  type SurveyDesignPreviewDevice,
  type SurveyLayoutId,
} from '@/data/mock-survey-design';
import styles from './SurveyDesignPreview.module.css';

function checkMarkDataUri(stroke: string): string {
  const encoded = encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
  return `url("data:image/svg+xml,${encoded}")`;
}

interface SurveyDesignPreviewProps {
  layout: SurveyLayoutId;
  themeId: string;
  customize: SurveyDesignCustomizeSettings;
  behavior: SurveyDesignBehaviorSettings;
  device: SurveyDesignPreviewDevice;
}

function getBackgroundStyle(customize: SurveyDesignCustomizeSettings): CSSProperties {
  if (customize.surveyBackgroundImage) {
    return {
      backgroundColor: customize.surveyBackground,
      backgroundImage: `url(${customize.surveyBackgroundImage})`,
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      backgroundSize: '120px auto',
    };
  }

  if (customize.backgroundStyle === 'gradient') {
    return {
      background: `linear-gradient(180deg, ${customize.surveyBackground} 0%, ${customize.themeColor}12 100%)`,
    };
  }

  if (customize.backgroundStyle === 'pattern') {
    return {
      backgroundColor: customize.surveyBackground,
      backgroundImage: `radial-gradient(${customize.themeColor}22 1px, transparent 1px)`,
      backgroundSize: '12px 12px',
    };
  }

  return { backgroundColor: customize.surveyBackground };
}

function RetroLayoutPreview({
  themeId,
  customize,
  behavior,
}: {
  themeId: string;
  customize: SurveyDesignCustomizeSettings;
  behavior: SurveyDesignBehaviorSettings;
}) {
  const theme = getSurveyDesignTheme(themeId);
  const contrast = getSurveyDesignThemeContrast(theme);
  const preview = SURVEY_DESIGN_PREVIEW_RETRO;
  const cssVars = {
    '--survey-design-bg': customize.surveyBackground || theme.backgroundColor,
    '--survey-design-header': customize.themeColor || theme.headerColor,
    '--survey-design-accent': customize.progressBar || theme.optionAccentColor,
    '--survey-design-button': customize.submitButton || theme.buttonColor,
    '--survey-design-font': getSurveyDesignFontFamily(customize.fontFamily),
    '--retro-option-bg': contrast.optionRowBg,
    '--retro-option-text': customize.answer.color || contrast.optionText,
    '--retro-button-text': customize.buttonText.color || contrast.buttonText,
    '--retro-progress-track': contrast.progressTrack,
    '--retro-progress-label': contrast.progressLabel,
    '--retro-check-mark': checkMarkDataUri(contrast.checkMark),
    '--retro-question-color': customize.question.color,
    '--retro-question-size': `${customize.question.sizePx}px`,
    '--retro-question-weight': String(getSurveyDesignFontWeight(customize.question.weight)),
  } as CSSProperties;

  return (
    <div className={styles.retroPage} style={cssVars}>
      <div className={styles.retroCard}>
        <div className={styles.retroLogo}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/questionpro-mark.png"
            alt="QuestionPro"
            className={styles.retroLogoImage}
          />
        </div>

        {customize.showProgressBar ? (
          <div className={styles.retroProgress} aria-hidden>
            <div className={styles.retroProgressTrack}>
              <div
                className={styles.retroProgressFill}
                style={{ width: `${preview.progressPercent}%` }}
              />
            </div>
            <span className={styles.retroProgressText}>{preview.progressPercent}%</span>
          </div>
        ) : null}

        <div className={styles.retroQuestion}>
          <p className={styles.retroQuestionText}>{preview.questionText}</p>
          <ul className={styles.retroOptionList}>
            {preview.options.map((option, index) => (
              <li key={option}>
                <label className={styles.retroOption}>
                  <span className={styles.retroOptionLabel}>{option}</span>
                  <span className={styles.retroOptionControl}>
                    <input
                      type="radio"
                      name="design-preview-retro-option"
                      className={styles.retroOptionRadio}
                      defaultChecked={index === 0}
                      readOnly
                    />
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className={styles.retroNav}>
        <button
          type="button"
          className={`${styles.retroBackBtn} ${
            behavior.allowBackNavigation ? '' : styles.retroBackBtnDisabled
          }`}
          aria-label="Back"
        >
          ←
        </button>
        <button type="button" className={styles.retroNextBtn}>
          Next <span aria-hidden>→</span>
        </button>
      </div>
    </div>
  );
}

export function SurveyDesignPreview({
  layout,
  themeId,
  customize,
  behavior,
  device,
}: SurveyDesignPreviewProps) {
  const theme = getSurveyDesignTheme(themeId);
  const contrast = getSurveyDesignThemeContrast(theme);
  const preview = SURVEY_DESIGN_PREVIEW;
  const cssVars = {
    '--survey-design-bg': customize.surveyBackground || theme.backgroundColor,
    '--survey-design-header': customize.themeColor || theme.headerColor,
    '--survey-design-accent': customize.progressBar || theme.optionAccentColor,
    '--survey-design-button': customize.submitButton || theme.buttonColor,
    '--survey-design-font': getSurveyDesignFontFamily(customize.fontFamily),
    '--survey-design-text': customize.question.color || contrast.pageText,
    '--survey-design-muted': contrast.mutedText,
    '--survey-design-button-text': customize.buttonText.color || contrast.buttonText,
    '--survey-design-content': customize.contentArea,
    '--survey-design-title-bg': customize.titleBackground,
    '--survey-design-logo-bg': customize.logoBackground,
    '--survey-design-answer-hover': customize.answerHover,
    '--survey-design-answer-color': customize.answer.color,
    '--survey-design-answer-size': `${customize.answer.sizePx}px`,
    '--survey-design-answer-weight': String(getSurveyDesignFontWeight(customize.answer.weight)),
    '--survey-design-question-size': `${customize.question.sizePx}px`,
    '--survey-design-question-weight': String(getSurveyDesignFontWeight(customize.question.weight)),
    '--survey-design-button-size': `${customize.buttonText.sizePx}px`,
    '--survey-design-button-weight': String(getSurveyDesignFontWeight(customize.buttonText.weight)),
    '--survey-design-title-color': customize.title.color,
    '--survey-design-title-size': `${customize.title.sizePx}px`,
    '--survey-design-title-weight': String(getSurveyDesignFontWeight(customize.title.weight)),
  } as CSSProperties;

  const shellClass =
    device === 'tablet'
      ? `${styles.monitorShell} ${styles.monitorShellTablet}`
      : device === 'mobile'
        ? `${styles.monitorShell} ${styles.monitorShellMobile}`
        : styles.monitorShell;

  return (
    <div className={styles.previewPane}>
      <div className={styles.previewStage}>
        <div className={shellClass}>
          <div className={styles.monitorBezel}>
            {layout === 'retro' ? (
              <RetroLayoutPreview
                themeId={themeId}
                customize={customize}
                behavior={behavior}
              />
            ) : (
              <div
                className={styles.surveyShell}
                style={{
                  ...cssVars,
                  ...getBackgroundStyle(customize),
                }}
              >
                <header
                  className={styles.surveyHeader}
                  style={{ backgroundColor: customize.themeColor || theme.headerColor }}
                >
                  <span className={styles.surveyHeaderTitle}>{preview.surveyTitle}</span>
                  <button
                    type="button"
                    className={styles.surveyHeaderClose}
                    aria-hidden
                    tabIndex={-1}
                  >
                    <span className="wm-logout" />
                  </button>
                </header>

                {customize.showProgressBar ? (
                  <div className={styles.progressBar} aria-hidden>
                    <div className={styles.progressBarFill} />
                  </div>
                ) : null}

                <div className={styles.surveyBody}>
                  <div className={styles.surveyCanvas}>
                    <div className={styles.questionCard}>
                      {behavior.showRequiredIndicator ? (
                        <p className={styles.requiredNote}>
                          Questions marked with a * are required
                        </p>
                      ) : null}

                      <div className={styles.questionTitleRow}>
                        <h2 className={styles.questionTitle}>
                          {behavior.showRequiredIndicator ? (
                            <span className={styles.requiredMark} aria-hidden>
                              *{' '}
                            </span>
                          ) : null}
                          {preview.questionText}
                        </h2>
                        <span className={`wm-help-outline ${styles.helpIcon}`} aria-hidden />
                      </div>

                      <ul className={styles.optionList}>
                        {preview.options.map((option) => (
                          <li key={option}>
                            <label className={styles.optionLabel}>
                              <input
                                type="radio"
                                name="design-preview-option"
                                className={styles.optionRadio}
                                defaultChecked={option === 'Yes'}
                                readOnly
                              />
                              <span>{option}</span>
                            </label>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {layout === 'focus' ? (
                    <div className={styles.focusFooter}>
                      <span
                        className={`${styles.backBtn} ${
                          behavior.allowBackNavigation ? '' : styles.backBtnDisabled
                        }`}
                        aria-hidden
                      >
                        <span className="wm-arrow-back" />
                      </span>
                      <button type="button" className={styles.nextBtn}>
                        Next
                      </button>
                    </div>
                  ) : (
                    <div className={styles.focusFooter}>
                      <button type="button" className={styles.nextBtn}>
                        Submit
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SurveyDesignPreviewToolbar({
  device,
  onDeviceChange,
}: {
  device: SurveyDesignPreviewDevice;
  onDeviceChange: (device: SurveyDesignPreviewDevice) => void;
}) {
  const devices: { id: SurveyDesignPreviewDevice; icon: string; label: string }[] = [
    { id: 'desktop', icon: 'wm-desktop-windows', label: 'Desktop preview' },
    { id: 'tablet', icon: 'wm-tablet', label: 'Tablet preview' },
    { id: 'mobile', icon: 'wm-smartphone', label: 'Mobile preview' },
  ];

  return (
    <div className={styles.previewToolbar}>
      <div className={styles.deviceToggleGroup} role="group" aria-label="Preview device">
        {devices.map((item) => (
          <button
            key={item.id}
            type="button"
            className={device === item.id ? styles.deviceToggleBtnActive : styles.deviceToggleBtn}
            aria-label={item.label}
            aria-pressed={device === item.id}
            onClick={() => onDeviceChange(item.id)}
          >
            <span className={item.icon} aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}
