'use client';

import { Fragment, useMemo, useState } from 'react';
import type { SurveyPreviewDevice } from '@/components/surveys/SurveyPreviewDeviceContext';
import { plainTextFromRichValue } from '@/components/surveys/rich-text-utils';
import type {
  SurveyFullPreviewQuestion,
  SurveyFullPreviewSession,
} from '@/data/survey-full-preview-session';
import styles from './OpiniumSurveyPreview.module.css';

interface OpiniumSurveyPreviewProps {
  session: SurveyFullPreviewSession;
}

const DEVICE_OPTIONS: { id: SurveyPreviewDevice; icon: string; label: string }[] = [
  { id: 'desktop', icon: 'wm-desktop-windows', label: 'Desktop preview' },
  { id: 'tablet', icon: 'wm-tablet', label: 'Tablet preview' },
  { id: 'mobile', icon: 'wm-smartphone', label: 'Mobile preview' },
];

function initialIndex(session: SurveyFullPreviewSession): number {
  if (!session.startQuestionId) return 0;
  const found = session.questions.findIndex(
    (question) => question.id === session.startQuestionId
  );
  return found >= 0 ? found : 0;
}

function DropdownAnswer({
  question,
  value,
  onChange,
}: {
  question: SurveyFullPreviewQuestion;
  value: string;
  onChange: (optionId: string) => void;
}) {
  const answered = value.length > 0;

  return (
    <div className={`dropdown${answered ? ' has-value' : ''}`}>
      <select
        className={`dropdown-select${answered ? ' is-answered' : ' is-placeholder'}`}
        value={value}
        aria-label={plainTextFromRichValue(question.text) || 'Select an answer'}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select an answer</option>
        {question.options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function QuestionAnswerBody({
  question,
  selected,
  onSelectRadio,
  onToggleCheckbox,
  onTextChange,
  onFieldChange,
}: {
  question: SurveyFullPreviewQuestion;
  selected: string | string[] | Record<string, string> | undefined;
  onSelectRadio: (optionId: string) => void;
  onToggleCheckbox: (optionId: string) => void;
  onTextChange: (value: string) => void;
  onFieldChange: (fieldId: string, value: string) => void;
}) {
  if (question.inputKind === 'message') {
    return null;
  }

  if (question.inputKind === 'text') {
    if (question.options.length > 0) {
      const fields =
        selected && typeof selected === 'object' && !Array.isArray(selected)
          ? selected
          : {};
      return (
        <div className={styles.fieldStack}>
          {question.options.map((option) => (
            <label key={option.id} className={styles.fieldRow}>
              <span className={styles.fieldLabel}>{option.label}</span>
              <input
                type="text"
                className={styles.textField}
                value={fields[option.id] ?? ''}
                onChange={(event) => onFieldChange(option.id, event.target.value)}
              />
            </label>
          ))}
        </div>
      );
    }

    return (
      <textarea
        className={styles.textInput}
        rows={4}
        value={typeof selected === 'string' ? selected : ''}
        onChange={(event) => onTextChange(event.target.value)}
        aria-label={plainTextFromRichValue(question.text) || 'Answer'}
      />
    );
  }

  if (question.inputKind === 'dropdown') {
    return (
      <DropdownAnswer
        question={question}
        value={typeof selected === 'string' ? selected : ''}
        onChange={onSelectRadio}
      />
    );
  }

  const isImage =
    question.inputKind === 'image-radio' || question.inputKind === 'image-checkbox';
  const isCheckbox =
    question.inputKind === 'checkbox' || question.inputKind === 'image-checkbox';

  if (
    question.buttonType === 'padded' &&
    !isImage &&
    (question.inputKind === 'radio' || question.inputKind === 'checkbox')
  ) {
    return (
      <ul className="option-buttons">
        {question.options.map((option) => {
          const isChecked = isCheckbox
            ? Array.isArray(selected) && selected.includes(option.id)
            : selected === option.id;
          return (
            <li key={option.id}>
              <button
                type="button"
                className={`option-button${isChecked ? ' is-selected' : ''}`}
                aria-pressed={isChecked}
                onClick={() =>
                  isCheckbox ? onToggleCheckbox(option.id) : onSelectRadio(option.id)
                }
              >
                {option.label}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className={isImage ? styles.imageOptions : 'options'}>
      {question.options.map((option, optionIndex) => {
        const isChecked = isCheckbox
          ? Array.isArray(selected) && selected.includes(option.id)
          : selected === option.id;
        const hasImage = Boolean(option.imageSrc);
        const groupLabel = option.groupLabel?.trim();
        const previousGroup =
          question.options[optionIndex - 1]?.groupLabel?.trim() || undefined;
        const showGroupHeader = Boolean(
          !isImage && groupLabel && groupLabel !== previousGroup
        );
        const inputId = `q-${question.id}-${option.id}`;
        const selectOption = () =>
          isCheckbox ? onToggleCheckbox(option.id) : onSelectRadio(option.id);

        if (!isImage) {
          return (
            <Fragment key={option.id}>
              {showGroupHeader ? (
                <li className="option-group" role="presentation">
                  {groupLabel}
                </li>
              ) : null}
              <li className="option">
                <span className="option-control">
                  <input
                    id={inputId}
                    type={isCheckbox ? 'checkbox' : 'radio'}
                    name={`q-${question.id}`}
                    checked={isChecked}
                    onChange={selectOption}
                  />
                </span>
                <label className="option-label" htmlFor={inputId}>
                  {option.label}
                </label>
              </li>
            </Fragment>
          );
        }

        return (
          <Fragment key={option.id}>
            <li className={hasImage ? styles.imageOption : styles.imageOptionTextOnly}>
              <button
                type="button"
                className={hasImage ? styles.imageOptionMain : styles.imageOptionMainText}
                onClick={selectOption}
              >
                {hasImage ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={option.imageSrc}
                      alt={option.imageAlt ?? option.label}
                      className={styles.optionImage}
                    />
                    <span className={styles.imageOptionCaption}>{option.label}</span>
                  </>
                ) : (
                  <span className={styles.imageOptionCaption}>{option.label}</span>
                )}
              </button>
              <span className={styles.imageOptionControl}>
                <input
                  type={isCheckbox ? 'checkbox' : 'radio'}
                  name={`q-${question.id}`}
                  checked={isChecked}
                  onChange={selectOption}
                />
              </span>
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}

export function OpiniumSurveyPreview({ session }: OpiniumSurveyPreviewProps) {
  const questions = session.questions;
  const [device, setDevice] = useState<SurveyPreviewDevice>('desktop');
  const [index, setIndex] = useState(() => initialIndex(session));
  const [answers, setAnswers] = useState<
    Record<string, string | string[] | Record<string, string>>
  >({});
  const [done, setDone] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const total = Math.max(questions.length, 1);
  const progressPercent = done
    ? 100
    : questions.length === 0
      ? 0
      : Math.round(((index + 1) / total) * 100);

  const question = questions[index];
  const selected = question ? answers[question.id] : undefined;

  const canGoNext = useMemo(() => {
    if (!question) return false;
    if (question.inputKind === 'message') return true;
    if (!question.required) return true;
    if (question.inputKind === 'checkbox' || question.inputKind === 'image-checkbox') {
      return Array.isArray(selected) && selected.length > 0;
    }
    if (question.inputKind === 'text') {
      if (question.options.length > 0) {
        const fields =
          selected && typeof selected === 'object' && !Array.isArray(selected)
            ? selected
            : {};
        return question.options.every((option) => (fields[option.id] ?? '').trim().length > 0);
      }
      return typeof selected === 'string' && selected.trim().length > 0;
    }
    return typeof selected === 'string' && selected.length > 0;
  }, [question, selected]);

  function selectRadio(optionId: string): void {
    if (!question) return;
    setValidationError(null);
    setAnswers((prev) => ({ ...prev, [question.id]: optionId }));
  }

  function toggleCheckbox(optionId: string): void {
    if (!question) return;
    setValidationError(null);
    setAnswers((prev) => {
      const current = Array.isArray(prev[question.id])
        ? [...(prev[question.id] as string[])]
        : [];
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  }

  function handleBack(): void {
    setValidationError(null);
    if (done) {
      setDone(false);
      return;
    }
    setIndex((prev) => Math.max(0, prev - 1));
  }

  function handleNext(): void {
    if (!question) return;
    if (question.required && !canGoNext) {
      setValidationError('Please answer this question.');
      return;
    }
    setValidationError(null);
    if (index >= questions.length - 1) {
      setDone(true);
      return;
    }
    setIndex((prev) => prev + 1);
  }

  const surveyBody =
    questions.length === 0 ? (
      <div className={styles.page}>
        <div className="survey-card">
          <div className="survey-content">
            <div className={styles.logoWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/questionpro-mark.png"
                alt="QuestionPro"
                className={styles.logoImage}
              />
            </div>
            <div className="question">
              <p className="question-text">
                {session.sectionTitle
                  ? `${session.sectionTitle} has no questions to preview yet.`
                  : 'This survey has no questions to preview yet.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div className={styles.page}>
        <div className="survey-card">
          <div className="survey-content">
            <div className={styles.logoWrap}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/questionpro-mark.png"
                alt="QuestionPro"
                className={styles.logoImage}
              />
            </div>

            <div className="progress" aria-hidden>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
              </div>
              <span className="progress-text">{progressPercent}%</span>
            </div>

            {done ? (
              <div className="question">
                <p className="question-text">Thank you. Your responses have been recorded.</p>
              </div>
            ) : question ? (
              <div className="question">
                {validationError ? (
                  <div className="validation-error" role="alert">
                    {validationError}
                  </div>
                ) : null}
                <div
                  className="question-text"
                  /* eslint-disable-next-line react/no-danger */
                  dangerouslySetInnerHTML={{ __html: question.text }}
                />
                <QuestionAnswerBody
                  question={question}
                  selected={selected}
                  onSelectRadio={selectRadio}
                  onToggleCheckbox={toggleCheckbox}
                  onTextChange={(value) => {
                    setValidationError(null);
                    setAnswers((prev) => ({ ...prev, [question.id]: value }));
                  }}
                  onFieldChange={(fieldId, value) => {
                    setValidationError(null);
                    setAnswers((prev) => {
                      const current =
                        prev[question.id] &&
                        typeof prev[question.id] === 'object' &&
                        !Array.isArray(prev[question.id])
                          ? { ...(prev[question.id] as Record<string, string>) }
                          : {};
                      return {
                        ...prev,
                        [question.id]: { ...current, [fieldId]: value },
                      };
                    });
                  }}
                />
              </div>
            ) : null}
          </div>
        </div>

        <div className="nav-buttons">
          <button
            type="button"
            className="btn-page btn-prev"
            aria-label="Back"
            disabled={!done && index === 0}
            onClick={handleBack}
          />
          {!done ? (
            <button type="button" className="btn-page btn-next" onClick={handleNext}>
              {index >= questions.length - 1 ? 'Finish' : 'Next'}
            </button>
          ) : (
            <button
              type="button"
              className="btn-page btn-next"
              onClick={() => window.close()}
            >
              Close
            </button>
          )}
        </div>
      </div>
    );

  return (
    <div className={styles.root}>
      <div className={styles.toolbar}>
        <span className={styles.toolbarTitle}>Survey preview</span>
        <div className={styles.toolbarActions} role="group" aria-label="Preview device">
          {DEVICE_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={
                device === item.id ? styles.toolbarIconBtnActive : styles.toolbarIconBtn
              }
              aria-label={item.label}
              aria-pressed={device === item.id}
              onClick={() => setDevice(item.id)}
            >
              <span className={item.icon} aria-hidden />
            </button>
          ))}
          <button
            type="button"
            className={styles.toolbarIconBtn}
            aria-label="Close preview"
            onClick={() => window.close()}
          >
            <span className="wm-close" aria-hidden />
          </button>
        </div>
      </div>

      <div
        className={`${styles.deviceViewport} ${
          device === 'tablet'
            ? styles.deviceViewportTablet
            : device === 'mobile'
              ? styles.deviceViewportMobile
              : styles.deviceViewportDesktop
        }`}
      >
        {device === 'mobile' ? (
          <div className={styles.phoneShell}>
            <div className={styles.phoneStatusBar} aria-hidden>
              <span>9:41</span>
              <span className={styles.phoneStatusIcons}>
                <span className={styles.phoneStatusSignal} />
                <span>5G</span>
                <span>100%</span>
              </span>
            </div>
            <div className={`${styles.phoneScreen} ${styles.deviceContentMobile}`}>
              {surveyBody}
            </div>
          </div>
        ) : (
          <div
            className={`${styles.deviceFrame} ${
              device === 'tablet' ? styles.deviceFrameTablet : ''
            } ${device === 'tablet' ? styles.deviceContentTablet : ''}`}
          >
            {surveyBody}
          </div>
        )}
      </div>
    </div>
  );
}
