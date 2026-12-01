import type {
  SurveyQuestion,
  SurveySection,
} from '@/data/mock-survey-detail';
import { toEditorHtml } from '@/components/surveys/rich-text-utils';

function toPlainText(value: string): string {
  if (!value) return '';
  return value.replace(/<[^>]*>/g, '').trim();
}

/** Keep editor rich text (color, bold, breaks) for Opinium preview rendering. */
function toPreviewRichHtml(value: string, fallback = ''): string {
  const html = toEditorHtml(value?.trim() ? value : fallback);
  return html || fallback;
}

export type SurveyFullPreviewInputKind =
  | 'radio'
  | 'checkbox'
  | 'dropdown'
  | 'text'
  | 'image-radio'
  | 'image-checkbox'
  | 'message';

export interface SurveyFullPreviewOption {
  id: string;
  label: string;
  imageSrc?: string;
  imageAlt?: string;
  /** Radio-style exclusive answer within multi-select. */
  exclusive?: boolean;
  /** Optional display group header (e.g. "Online"). */
  groupLabel?: string;
}

export interface SurveyFullPreviewQuestion {
  id: string;
  code: string;
  text: string;
  required?: boolean;
  inputKind: SurveyFullPreviewInputKind;
  /** Choice display. `padded` renders options as a button grid. */
  buttonType?: 'default' | 'padded';
  /** Advance immediately when an option is chosen. */
  autoSubmitOnSelection?: boolean;
  options: SurveyFullPreviewOption[];
}

export interface SurveyFullPreviewSession {
  surveyId: number;
  surveyTitle: string;
  /** When set, only questions from this block are previewed. */
  sectionId?: string;
  sectionTitle?: string;
  /** Jump to this question when the preview opens. */
  startQuestionId?: string;
  questions: SurveyFullPreviewQuestion[];
}

export function surveyFullPreviewStorageKey(surveyId: number): string {
  return `survey-full-preview-v1-${surveyId}`;
}

/** localStorage so data is available when preview opens in a new browser tab. */
export function writeSurveyFullPreviewSession(session: SurveyFullPreviewSession): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    surveyFullPreviewStorageKey(session.surveyId),
    JSON.stringify(session)
  );
}

export function readSurveyFullPreviewSession(
  surveyId: number
): SurveyFullPreviewSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(surveyFullPreviewStorageKey(surveyId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SurveyFullPreviewSession;
  } catch {
    return null;
  }
}

function optionsFromLabels(
  labels: string[],
  prefix: string
): SurveyFullPreviewOption[] {
  return labels.map((label, index) => ({
    id: `${prefix}-${index + 1}`,
    label,
  }));
}

function mapQuestionOptions(question: SurveyQuestion): SurveyFullPreviewOption[] {
  return (question.options ?? []).map((option) => ({
    id: option.id,
    label: toPlainText(option.label) || option.label || 'Option',
    imageSrc: option.imageSrc,
    imageAlt: option.imageAlt,
    exclusive: Boolean(option.exclusive),
    groupLabel: option.groupLabel?.trim() || undefined,
  }));
}

function mapMatrixRowsAsOptions(question: SurveyQuestion): SurveyFullPreviewOption[] {
  return (question.matrix?.rows ?? []).map((row) => ({
    id: row.id,
    label: toPlainText(row.label) || row.label || 'Row',
    imageSrc: row.imageSrc,
    imageAlt: row.imageAlt,
  }));
}

/** Normalize any editor question into an Opinium-previewable shape. */
export function toSurveyFullPreviewQuestion(
  question: SurveyQuestion
): SurveyFullPreviewQuestion {
  const text = toPreviewRichHtml(question.text, question.code);
  const buttonType: 'default' | 'padded' =
    question.buttonType === 'padded' ? 'padded' : 'default';
  const base = {
    id: question.id,
    code: question.code,
    text,
    required: question.required,
    buttonType,
    autoSubmitOnSelection: Boolean(question.autoSubmitOnSelection),
  };

  const kind = question.kind;
  const typeId = question.addQuestionTypeId;

  if (
    kind === 'presentation' ||
    kind === 'section-heading' ||
    kind === 'section-subheading' ||
    typeId === 'presentation' ||
    typeId === 'section-heading' ||
    typeId === 'section-subheading'
  ) {
    return { ...base, required: false, inputKind: 'message', options: [] };
  }

  if (
    kind === 'image-chooser-select-many' ||
    typeId === 'image-select-many'
  ) {
    return {
      ...base,
      inputKind: 'image-checkbox',
      options: mapQuestionOptions(question),
    };
  }

  if (
    kind === 'image-chooser-select-one' ||
    typeId === 'image-select-one'
  ) {
    return {
      ...base,
      inputKind: 'image-radio',
      options: mapQuestionOptions(question),
    };
  }

  if (kind === 'image-chooser-rating' || typeId === 'image-rating') {
    return {
      ...base,
      inputKind: 'image-radio',
      options: mapMatrixRowsAsOptions(question),
    };
  }

  if (
    typeId === 'comment-box' ||
    typeId === 'single-row' ||
    typeId === 'email' ||
    typeId === 'captcha' ||
    kind === 'lookup-table' ||
    typeId === 'lookup-table'
  ) {
    return { ...base, inputKind: 'text', options: [] };
  }

  if (typeId === 'contact' || typeId === 'contact-information') {
    const fields = mapQuestionOptions(question);
    return {
      ...base,
      inputKind: 'text',
      options:
        fields.length > 0
          ? fields
          : optionsFromLabels(['Full name', 'Email', 'Phone'], `${question.id}-contact`),
    };
  }

  if (kind === 'nps' || typeId === 'nps') {
    return {
      ...base,
      inputKind: 'radio',
      options: Array.from({ length: 11 }, (_, score) => ({
        id: `${question.id}-nps-${score}`,
        label: String(score),
      })),
    };
  }

  if (kind === 'thumbs-up-down' || typeId === 'thumbs') {
    const thumbs = question.thumbsUpDown?.choices ?? [];
    return {
      ...base,
      inputKind: 'radio',
      options:
        thumbs.length > 0
          ? thumbs.map((choice) => ({ id: choice.id, label: choice.label }))
          : optionsFromLabels(['Thumbs up', 'Thumbs down'], `${question.id}-thumbs`),
    };
  }

  if (kind === 'smiley-rating' || typeId === 'smiley-rating') {
    const smileys = question.smileyRating?.options ?? [];
    return {
      ...base,
      inputKind: 'radio',
      options:
        smileys.length > 0
          ? smileys.map((option) => ({
              id: option.id,
              label: option.label,
            }))
          : optionsFromLabels(
              ['Very unsatisfied', 'Unsatisfied', 'Neutral', 'Satisfied', 'Very satisfied'],
              `${question.id}-smiley`
            ),
    };
  }

  if (
    kind === 'star-rating' ||
    typeId === 'star-rating' ||
    kind === 'text-slider' ||
    typeId === 'text-slider' ||
    kind === 'numeric-slider' ||
    typeId === 'numeric-slider' ||
    kind === 'multi-point-scales' ||
    typeId === 'multi-point-scales' ||
    kind === 'matrix-multi-select' ||
    typeId === 'multi-select-matrix' ||
    kind === 'matrix-spreadsheet' ||
    typeId === 'spreadsheet' ||
    kind === 'flex-matrix' ||
    typeId === 'flex-matrix' ||
    kind === 'drag-drop' ||
    typeId === 'drag-drop'
  ) {
    const rows = mapMatrixRowsAsOptions(question);
    const columns = (question.matrix?.columns ?? []).map((column) => ({
      id: column.id,
      label: toPlainText(column.label) || column.label || 'Column',
    }));
    const isMulti =
      kind === 'matrix-multi-select' ||
      typeId === 'multi-select-matrix' ||
      kind === 'drag-drop' ||
      typeId === 'drag-drop';
    return {
      ...base,
      inputKind: isMulti ? 'checkbox' : 'radio',
      options:
        rows.length > 0
          ? rows
          : columns.length > 0
            ? columns
            : optionsFromLabels(['Option 1', 'Option 2', 'Option 3'], `${question.id}-matrix`),
    };
  }

  if (kind === 'van-westendorp' || typeId === 'van-westendorp') {
    const rows = question.vanWestendorp?.rows ?? [];
    return {
      ...base,
      inputKind: 'text',
      options:
        rows.length > 0
          ? rows.map((row) => ({
              id: row.id,
              label: row.prompt,
            }))
          : optionsFromLabels(
              ['Too expensive', 'Expensive', 'Bargain', 'Too cheap'],
              `${question.id}-vwp`
            ),
    };
  }

  if (kind === 'conjoint' || typeId === 'conjoint') {
    return {
      ...base,
      inputKind: 'radio',
      options: optionsFromLabels(
        ['Concept A', 'Concept B', 'None of these'],
        `${question.id}-conjoint`
      ),
    };
  }

  if (kind === 'constant-sum' || typeId === 'constant-sum') {
    return {
      ...base,
      inputKind: 'text',
      options: mapQuestionOptions(question),
    };
  }

  if (kind === 'rank-order' || typeId === 'rank-order') {
    return {
      ...base,
      inputKind: 'radio',
      options: mapQuestionOptions(question),
    };
  }

  if (kind === 'deep-dive-follow-ups' || typeId === 'deepdive' || typeId === 'deep-dive') {
    return {
      ...base,
      inputKind: 'message',
      required: false,
      options: [],
      text: text || 'DeepDive follow-up preview',
    };
  }

  if (kind === 'listenai' || typeId === 'listenai') {
    return {
      ...base,
      inputKind: 'message',
      required: false,
      options: [],
      text: text || 'ListenAI conversation preview',
    };
  }

  if (question.inputKind === 'checkbox' || typeId === 'select-many') {
    return {
      ...base,
      inputKind: 'checkbox',
      options: mapQuestionOptions(question),
    };
  }

  if (typeId === 'dropdown' || typeId === 'drop-down') {
    return {
      ...base,
      inputKind: 'dropdown',
      options: mapQuestionOptions(question),
    };
  }

  if (typeId === 'open-ended') {
    return { ...base, inputKind: 'text', options: [] };
  }

  const options = mapQuestionOptions(question);
  return {
    ...base,
    inputKind: 'radio',
    options:
      options.length > 0
        ? options
        : optionsFromLabels(['Option 1', 'Option 2'], `${question.id}-fallback`),
  };
}

export function buildSurveyFullPreviewSession(args: {
  surveyId: number;
  surveyTitle: string;
  sections: SurveySection[];
  sectionId?: string;
  startQuestionId?: string;
}): SurveyFullPreviewSession {
  const scopedSections = args.sectionId
    ? args.sections.filter((section) => section.id === args.sectionId)
    : args.sections;
  const sectionTitle = args.sectionId ? scopedSections[0]?.title : undefined;

  const questions: SurveyFullPreviewQuestion[] = scopedSections.flatMap((section) =>
    section.questions
      .filter((question) => !question.editorHidden)
      .map((question) => toSurveyFullPreviewQuestion(question))
  );

  return {
    surveyId: args.surveyId,
    surveyTitle: args.surveyTitle,
    sectionId: args.sectionId,
    sectionTitle,
    startQuestionId: args.startQuestionId,
    questions,
  };
}

export function openSurveyFullPreview(
  surveyId: number,
  session: SurveyFullPreviewSession
): void {
  writeSurveyFullPreviewSession(session);
  window.open(
    `${window.location.origin}/preview/${surveyId}/survey`,
    '_blank',
    'noopener,noreferrer'
  );
}
