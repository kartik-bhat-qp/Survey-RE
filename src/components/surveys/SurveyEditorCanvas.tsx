'use client';

import dynamic from 'next/dynamic';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type SyntheticEvent } from 'react';
import { useWuShowToast } from '@npm-questionpro/wick-ui-lib';
import type {
  SurveyDetail,
  SurveyMatrix,
  SurveyQuestion,
  SurveyQuestionOption,
  SurveyQuestionConjoint,
  SurveySection,
  FlexMatrixCellType,
} from '@/data/mock-survey-detail';
import {
  createDefaultLookupTableData,
  createDefaultLookupTableOptions,
  createDefaultMultiPointMatrix,
  createDefaultMatrixMultiSelectMatrix,
  createDefaultMatrixSpreadsheetMatrix,
  createDefaultFlexMatrix,
  createFlexMatrixColumn,
  createDefaultStarRatingMatrix,
  createDefaultSmileyRatingData,
  createDefaultThumbsUpDownData,
  createDefaultTextSliderMatrix,
  createDefaultNumericSliderMatrix,
  createDefaultImageChooserSelectOneOptions,
  createDefaultImageChooserSelectManyOptions,
  createDefaultImageChooserRatingMatrix,
  createDefaultRankOrderOptions,
  createDefaultConstantSumOptions,
  createDefaultDragDropMatrix,
  DEFAULT_STAR_RATING_QUESTION_TEXT,
  DEFAULT_SMILEY_RATING_QUESTION_TEXT,
  DEFAULT_THUMBS_QUESTION_TEXT,
  DEFAULT_TEXT_SLIDER_QUESTION_TEXT,
  DEFAULT_NUMERIC_SLIDER_QUESTION_TEXT,
  DEFAULT_IMAGE_CHOOSER_SELECT_ONE_QUESTION_TEXT,
  DEFAULT_IMAGE_CHOOSER_SELECT_MANY_QUESTION_TEXT,
  DEFAULT_IMAGE_CHOOSER_RATING_QUESTION_TEXT,
  DEFAULT_RANK_ORDER_QUESTION_TEXT,
  DEFAULT_CONSTANT_SUM_QUESTION_TEXT,
  DEFAULT_DRAG_DROP_QUESTION_TEXT,
  createDefaultVanWestendorpData,
  cloneConjointData,
  createDefaultConjointData,
  DEFAULT_CONJOINT_QUESTION_TEXT,
  DEFAULT_LOOKUP_TABLE_QUESTION_TEXT,
  DEFAULT_DROPDOWN_QUESTION_TEXT,
  DEFAULT_COMMENT_BOX_QUESTION_TEXT,
  DEFAULT_SINGLE_ROW_QUESTION_TEXT,
  DEFAULT_CONTACT_INFORMATION_QUESTION_TEXT,
  createDefaultDropdownOptions,
  createDefaultContactInformationOptions,
  SELECT_ONE_MAX_BULK_OPTIONS,
  DEFAULT_MULTI_POINT_QUESTION_TEXT,
  DEFAULT_MATRIX_MULTI_SELECT_QUESTION_TEXT,
  DEFAULT_MATRIX_SPREADSHEET_QUESTION_TEXT,
  DEFAULT_NPS_MAX_LABEL,
  DEFAULT_NPS_MIN_LABEL,
  DEFAULT_VAN_WESTENDORP_QUESTION_TEXT,
  DEFAULT_CAPTCHA_QUESTION_TEXT,
  RECAPTCHA_V3_SURVEY_ID,
} from '@/data/mock-survey-detail';
import {
  DEFAULT_SURVEY_CREATION_LANGUAGE,
  getSurveyCreationLanguageLabel,
  NEW_BLANK_SURVEY_ID,
  readBlankSurveyDraft,
} from '@/data/mock-survey-creation-flow';
import { isClientOnlySurveyId } from '@/lib/client-only-survey-ids';
import {
  AI_LENS_FOCUS_QUESTION_EVENT,
  isAiLensSurvey,
  type AiLensFocusQuestionDetail,
} from '@/data/mock-ai-lens';
import {
  PHISHING_ACCOUNT_REVIEW_COPY,
  isPublishSendPaused,
} from '@/data/mock-phishing-publish-hold';
import { generatedSurveyToSections } from '@/lib/ai-survey-generation';
import { requestAiSurveyGeneration } from '@/lib/request-ai-survey-generation';
import {
  buildCreateSurveyAgentReply,
  normalizeResearchAgentSurveyPrompt,
  type SurveyAiGenerationResult,
} from '@/data/mock-survey-ai-agent';
import { getQuestionTypePreview } from '@/data/mock-add-question-previews';
import {
  SectionBlockOptionsButton,
  type SectionBlockMenuAction,
} from '@/components/surveys/SectionBlockOptionsButton';
import { BlockFlowModal } from '@/components/surveys/BlockFlowModal';
import { LoopingModal } from '@/components/surveys/LoopingModal';
import {
  buildLoopReferenceOptions,
  getDefaultLoopRef,
  type LoopingState,
  type QuestionLoopContext,
} from '@/data/mock-looping';
import { toCriteriaQuestionsFromEditor } from '@/data/mock-survey-questions';
import { SurveyWorkspaceQuickTools } from '@/components/surveys/SurveyWorkspaceQuickTools';
import { ReorderQuestionsModal } from '@/components/surveys/ReorderQuestionsModal';
import { LookupTableBulkConversionModal } from '@/components/surveys/LookupTableBulkConversionModal';
import { LookupTableQuestionRow } from '@/components/surveys/LookupTableQuestionRow';
import { DropdownQuestionRow } from '@/components/surveys/DropdownQuestionRow';
import { CommentBoxQuestionRow } from '@/components/surveys/CommentBoxQuestionRow';
import { CaptchaQuestionRow } from '@/components/surveys/CaptchaQuestionRow';
import { SingleRowTextQuestionRow } from '@/components/surveys/SingleRowTextQuestionRow';
import { EmailAddressQuestionRow } from '@/components/surveys/EmailAddressQuestionRow';
import { ContactInformationQuestionRow } from '@/components/surveys/ContactInformationQuestionRow';
import { StarRatingQuestionRow } from '@/components/surveys/StarRatingQuestionRow';
import { SmileyRatingQuestionRow } from '@/components/surveys/SmileyRatingQuestionRow';
import { ThumbsUpDownQuestionRow } from '@/components/surveys/ThumbsUpDownQuestionRow';
import { TextSliderQuestionRow } from '@/components/surveys/TextSliderQuestionRow';
import { NumericSliderQuestionRow } from '@/components/surveys/NumericSliderQuestionRow';
import { ImageChooserSelectOneQuestionRow } from '@/components/surveys/ImageChooserSelectOneQuestionRow';
import { ImageChooserSelectManyQuestionRow } from '@/components/surveys/ImageChooserSelectManyQuestionRow';
import { ImageChooserRatingQuestionRow } from '@/components/surveys/ImageChooserRatingQuestionRow';
import { AddOptionHoverControl } from '@/components/surveys/AddOptionHoverControl';
import {
  AnswerOptionMenu,
  type AnswerOptionMenuAction,
} from '@/components/surveys/AnswerOptionMenu';
import answerMenuStyles from '@/components/surveys/AnswerOptionMenu.module.css';
import { RankOrderQuestionRow } from '@/components/surveys/RankOrderQuestionRow';
import { ConstantSumQuestionRow } from '@/components/surveys/ConstantSumQuestionRow';
import { DragDropQuestionRow } from '@/components/surveys/DragDropQuestionRow';
import {
  StaticContentQuestionRow,
  isStaticContentQuestionKind,
  resolveStaticContentVariant,
} from '@/components/surveys/StaticContentQuestionRow';
import { NpsQuestionRow } from '@/components/surveys/NpsQuestionRow';
import {
  SurveyAgentSidebar,
} from '@/components/surveys/SurveyAgentSidebar';
import { VanWestendorpQuestionRow } from '@/components/surveys/VanWestendorpQuestionRow';
import { ConjointQuestionRow } from '@/components/surveys/ConjointQuestionRow';
import { AddQuestionMenu } from '@/components/surveys/AddQuestionMenu';
import { BulkEditLinesModal } from '@/components/surveys/BulkEditLinesModal';
import { AssignOptionGroupModal } from '@/components/surveys/AssignOptionGroupModal';
import { BulkEditOptionsModal } from '@/components/surveys/BulkEditOptionsModal';
import { MultiPointScalesQuestionRow } from '@/components/surveys/MultiPointScalesQuestionRow';
import { MatrixMultiSelectQuestionRow } from '@/components/surveys/MatrixMultiSelectQuestionRow';
import { MatrixSpreadsheetQuestionRow } from '@/components/surveys/MatrixSpreadsheetQuestionRow';
import { FlexMatrixQuestionRow } from '@/components/surveys/FlexMatrixQuestionRow';
import type { QuestionMenuAction } from '@/components/surveys/QuestionOptionsMenu';
import { QuestionWorkspaceActions } from '@/components/surveys/QuestionWorkspaceActions';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { CaptchaQuestionSettingsPanel } from '@/components/surveys/CaptchaQuestionSettingsPanel';
import { DeepDiveFollowUpQuestionRow } from '@/components/surveys/DeepDiveFollowUpQuestionRow';
import { DeepDiveQuestionSettingsPanel } from '@/components/surveys/DeepDiveQuestionSettingsPanel';
import { ListenAIQuestionRow } from '@/components/surveys/ListenAIQuestionRow';
import { ListenAIQuestionSettingsPanel } from '@/components/surveys/ListenAIQuestionSettingsPanel';
import { MultiPointScalesSettingsPanel } from '@/components/surveys/MultiPointScalesSettingsPanel';
import { QuestionLogicModal } from '@/components/surveys/QuestionLogicModal';
import { QuestionSettingsPanel } from '@/components/surveys/QuestionSettingsPanel';
import { QuestionValidationModal } from '@/components/surveys/QuestionValidationModal';
import {
  QuestionRichTextField,
  plainTextFromRichValue,
} from '@/components/surveys/QuestionRichTextField';
import {
  getAndAdvanceAlternateFlipState,
  getDefaultSettingsForQuestion,
  normalizeAnswerDisplayOrder,
  normalizeRandomizeAnswerCount,
  type QuestionSettings,
} from '@/data/mock-question-settings';
import {
  getLinkedCommunityDisplay,
  getMatrixLinkedCommunityDisplay,
  type LinkedCommunityDisplay,
} from '@/data/mock-question-communities';
import {
  DEFAULT_CAPTCHA_SETTINGS,
  type CaptchaSettings,
} from '@/data/mock-captcha-settings';
import {
  DEFAULT_DEEPDIVE_FOLLOW_UP_SETTINGS,
  resolveDeepDiveFollowUpSettings,
  toPreviewDeepDiveSettings,
  type DeepDiveFollowUpQuestionConfig,
  type DeepDiveFollowUpSettings,
} from '@/data/mock-deepdive-question-settings';
import {
  canAddDeepDiveAt,
  createDeepDiveFollowUpConfigQuestion,
  DEEPDIVE_PLACE_BELOW_TARGET_TOAST,
  findDeepDiveFollowUpConfigQuestion,
  findSurveyQuestionById,
  hasDeepDiveAttachedToQuestion,
  isDeepDiveFollowUpConfigQuestion,
  isDeepDiveTargetSelected,
  nextVisibleQuestionNumber,
  migrateLegacyDeepDiveSurveySections,
  normalizeSurveyEditorSections,
  pickDefaultDeepDiveTarget,
  placeDeepDiveImmediatelyAfterTarget,
  readDeepDiveFollowUpQuestionConfig,
  surveyHasDeepDiveEligibleTarget,
  updateDeepDiveFollowUpConfigQuestion,
} from '@/data/mock-deepdive-follow-up-question';
import {
  createListenAiQuestion,
  findSurveyQuestionAcrossSections,
  getListenAiInsertError,
  isListenAiQuestion,
  isListenAiStudySelected,
  readListenAiConfig,
  toListenAiPreviewPayload,
  updateListenAiConfig,
  type ListenAiQuestionConfig,
} from '@/data/mock-listenai-question';
import { isListenAiIndependentConversation } from '@/data/mock-listenai-studies';
import { upsertListenAiStudyInCatalog } from '@/data/listenai-study-catalog';
import { AUDIO_INPUT_SURVEY_ID } from '@/data/mock-audio-input-survey';
import { OPINIUM_SURVEY_ID } from '@/data/mock-surveys';
import { createOpiniumSurveySections } from '@/data/mock-opinium-survey';
import {
  DEFAULT_MULTI_POINT_SETTINGS,
  DEFAULT_NEW_MULTI_POINT_QUESTION_SETTINGS,
  isCardsCarouselPreview,
  type MultiPointScalesSettings,
} from '@/data/mock-multi-point-settings';
import { collectPreviewPagesAfterQuestion, hasPageBreakAtSlot, getPageBreakSlotKey } from '@/data/survey-page-breaks';
import {
  isFirstSurveyQuestion,
  isSelectManyPreviewQuestion,
  toQuestionPreviewFollowUp,
} from '@/data/survey-question-preview-utils';
import {
  syncDeepDiveSettingsToPreviewSessions,
  writeCaptchaQuestionPreviewSession,
  writeConjointQuestionPreviewSession,
  writeMultiPointQuestionPreviewSession,
  writeOpenEndedQuestionPreviewSession,
  writeSelectManyQuestionPreviewSession,
  writeSelectOneQuestionPreviewSession,
  type OpenEndedQuestionType,
} from '@/data/survey-question-preview-session';
import {
  buildSurveyFullPreviewSession,
  openSurveyFullPreview,
} from '@/data/survey-full-preview-session';
import { toShowHideOptionsPreviewConfig } from '@/data/show-hide-options-preview';
import { QuotaControlOptionTag } from '@/components/surveys/QuotaControlOptionTag';
import { DynamicTextCommentsOptionIcon } from '@/components/surveys/DynamicTextCommentsOptionIcon';
import { ExtractedQuestionBanner } from '@/components/surveys/ExtractedQuestionBanner';
import { LinkedCommunityBanner } from '@/components/surveys/LinkedCommunityBanner';
import { ExtractionOptionTag } from '@/components/surveys/ExtractionOptionTag';
import {
  getExtractionOptionLabels,
  isExtractionLogicApplied,
  removeExtractedQuestionFromSection,
  upsertExtractedQuestionInSection,
} from '@/data/mock-question-extraction';
import type { SurveyQuestionExtractionSource } from '@/data/mock-survey-detail';
import {
  clearLookupTableUnsupportedLogic,
  collectLookupTableConversionLogicConflicts,
  createDefaultQuestionLogicState,
  getDynamicTextEnabledByOptionId,
  getDynamicTextTargetIds,
  getQuotaControlOptionLabels,
  isDynamicTextCommentsConfigured,
  isQuotaControlConfigured,
  isShowHideOptionsLogicApplied,
  type LookupTableConversionLogicConflict,
  type QuestionLogicState,
} from '@/data/mock-question-logic';
import {
  parseBulkEditOptionLines,
  serializeOptionsForBulkEdit,
  uniqueOptionGroupLabels,
} from '@/data/mock-option-groups';
import { useAnswerOptionReorder } from '@/hooks/useAnswerOptionReorder';
import {
  createDefaultQuestionValidation,
  type QuestionValidationState,
} from '@/data/mock-question-validation';
import { QuestionWorkspaceFooter } from '@/components/surveys/QuestionWorkspaceFooter';
import {
  useSurveyWorkspaceSections,
  type SurveyQuestionTarget,
  type QuestionCodeUpdate,
} from '@/components/surveys/SurveyWorkspaceSectionsContext';
import { useSurveyEditorBulkEdit } from '@/components/surveys/SurveyEditorBulkEditContext';
import {
  getLegacySurveyEditorSectionsStorageKey,
  getSurveyEditorSectionsMigrationFlag,
  getSurveyEditorSectionsStorageKey,
  readPersistedSurveyEditorValue,
  writePersistedSurveyEditorFlag,
} from '@/data/survey-editor-persistence';
import { usePersistedState } from '@/hooks/usePersistedState';
import styles from './SurveyEditorCanvas.module.css';

const WuButton = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuButton })),
  { ssr: false }
);

const WuCheckbox = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuCheckbox })),
  { ssr: false }
);

const WuTooltip = dynamic(
  () => import('@npm-questionpro/wick-ui-lib').then((m) => ({ default: m.WuTooltip })),
  { ssr: false }
);

interface SurveyEditorCanvasProps {
  detail: SurveyDetail;
}

function getAllQuestionKeys(sections: SurveySection[]): string[] {
  return sections.flatMap((section) =>
    section.questions.map((question) => `${section.id}:${question.id}`)
  );
}

function cloneMatrix(matrix: SurveyMatrix): SurveyMatrix {
  return {
    leftAnchor: matrix.leftAnchor,
    rightAnchor: matrix.rightAnchor,
    columns: matrix.columns.map((column) => ({ ...column })),
    rows: matrix.rows.map((row) => ({ ...row })),
  };
}

function cloneSections(sections: SurveySection[]): SurveySection[] {
  return sections.map((sec) => ({
    ...sec,
    questions: sec.questions.map((q) => ({
      ...q,
      options: q.options.map((o) => ({ ...o })),
      ...(q.matrix ? { matrix: cloneMatrix(q.matrix) } : {}),
      ...(q.nps ? { nps: { ...q.nps } } : {}),
      ...(q.vanWestendorp
        ? {
            vanWestendorp: {
              priceLabel: q.vanWestendorp.priceLabel,
              rows: q.vanWestendorp.rows.map((row) => ({ ...row })),
            },
          }
        : {}),
      ...(q.lookupTable ? { lookupTable: { ...q.lookupTable } } : {}),
      ...(q.extractionSource ? { extractionSource: { ...q.extractionSource } } : {}),
    })),
  }));
}

function isMultiPointScalesQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'multi-point-scales' && Boolean(question.matrix);
}

function isMatrixMultiSelectQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'matrix-multi-select' || question.addQuestionTypeId === 'multi-select-matrix';
}

function isMatrixSpreadsheetQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'matrix-spreadsheet' || question.addQuestionTypeId === 'spreadsheet';
}

function isFlexMatrixQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'flex-matrix' || question.addQuestionTypeId === 'flex-matrix';
}

function isStarRatingQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'star-rating' || question.addQuestionTypeId === 'star-rating';
}

function isSmileyRatingQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'smiley-rating' || question.addQuestionTypeId === 'smiley-rating';
}

function isThumbsUpDownQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'thumbs-up-down' || question.addQuestionTypeId === 'thumbs';
}

function isTextSliderQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'text-slider' || question.addQuestionTypeId === 'text-slider';
}

function isNumericSliderQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'numeric-slider' || question.addQuestionTypeId === 'numeric-slider';
}

function isImageChooserSelectOneQuestion(question: SurveyQuestion): boolean {
  return (
    question.kind === 'image-chooser-select-one' ||
    question.addQuestionTypeId === 'image-select-one'
  );
}

function isImageChooserSelectManyQuestion(question: SurveyQuestion): boolean {
  return (
    question.kind === 'image-chooser-select-many' ||
    question.addQuestionTypeId === 'image-select-many'
  );
}

function isImageChooserRatingQuestion(question: SurveyQuestion): boolean {
  return (
    question.kind === 'image-chooser-rating' || question.addQuestionTypeId === 'image-rating'
  );
}

function isRankOrderQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'rank-order' || question.addQuestionTypeId === 'rank-order';
}

function isConstantSumQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'constant-sum' || question.addQuestionTypeId === 'constant-sum';
}

function isDragDropQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'drag-drop' || question.addQuestionTypeId === 'drag-drop';
}

function isStaticContentQuestion(question: SurveyQuestion): boolean {
  return isStaticContentQuestionKind(question.kind, question.addQuestionTypeId);
}

function isNpsQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'nps';
}

function isVanWestendorpQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'van-westendorp';
}

function isConjointQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'conjoint' || question.addQuestionTypeId === 'conjoint';
}

function isLookupTableQuestion(question: SurveyQuestion): boolean {
  return question.kind === 'lookup-table' || question.addQuestionTypeId === 'lookup-table';
}

function isDropdownQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'dropdown';
}

function isCommentBoxQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'comment-box';
}

function isCaptchaQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'captcha';
}

function isDeepDiveConfigQuestion(question: SurveyQuestion): boolean {
  return isDeepDiveFollowUpConfigQuestion(question);
}

function isListenAiConfigQuestion(question: SurveyQuestion): boolean {
  return isListenAiQuestion(question);
}

function isSingleRowTextQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'single-row';
}

function isEmailAddressQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'email';
}

function isContactInformationQuestion(question: SurveyQuestion): boolean {
  return question.addQuestionTypeId === 'contact';
}

function isSelectOneQuestion(question: SurveyQuestion): boolean {
  return (
    !isLookupTableQuestion(question) &&
    !isDropdownQuestion(question) &&
    !isCommentBoxQuestion(question) &&
    !isCaptchaQuestion(question) &&
    !isDeepDiveConfigQuestion(question) &&
    !isListenAiConfigQuestion(question) &&
    !isSingleRowTextQuestion(question) &&
    !isEmailAddressQuestion(question) &&
    !isContactInformationQuestion(question) &&
    !isStarRatingQuestion(question) &&
    !isSmileyRatingQuestion(question) &&
    !isThumbsUpDownQuestion(question) &&
    !isTextSliderQuestion(question) &&
    !isNumericSliderQuestion(question) &&
    !isImageChooserSelectOneQuestion(question) &&
    !isImageChooserSelectManyQuestion(question) &&
    !isImageChooserRatingQuestion(question) &&
    !isRankOrderQuestion(question) &&
    !isConstantSumQuestion(question) &&
    !isDragDropQuestion(question) &&
    !isStaticContentQuestion(question) &&
    !isConjointQuestion(question) &&
    (question.addQuestionTypeId === 'select-one' ||
      (question.inputKind === 'radio' &&
        !isMultiPointScalesQuestion(question) &&
    !isMatrixMultiSelectQuestion(question) &&
    !isMatrixSpreadsheetQuestion(question) &&
    !isFlexMatrixQuestion(question) &&
        !isNpsQuestion(question) &&
        !isVanWestendorpQuestion(question) &&
        !isConjointQuestion(question)))
  );
}

function isSelectOnePreviewQuestion(
  question: SurveyQuestion,
  settings?: Pick<QuestionSettings, 'answerType'>
): boolean {
  return (
    !isSelectManyPreviewQuestion(question, settings) &&
    !isMultiPointScalesQuestion(question) &&
    !isMatrixMultiSelectQuestion(question) &&
    !isMatrixSpreadsheetQuestion(question) &&
    !isFlexMatrixQuestion(question) &&
    !isNpsQuestion(question) &&
    !isVanWestendorpQuestion(question) &&
    !isConjointQuestion(question) &&
    !isLookupTableQuestion(question) &&
    !isDropdownQuestion(question) &&
    !isCommentBoxQuestion(question) &&
    !isCaptchaQuestion(question) &&
    !isDeepDiveConfigQuestion(question) &&
    !isListenAiConfigQuestion(question) &&
    !isSingleRowTextQuestion(question) &&
    !isEmailAddressQuestion(question) &&
    !isContactInformationQuestion(question) &&
    !isStarRatingQuestion(question) &&
    !isSmileyRatingQuestion(question) &&
    !isThumbsUpDownQuestion(question) &&
    !isTextSliderQuestion(question) &&
    !isNumericSliderQuestion(question) &&
    !isImageChooserSelectOneQuestion(question) &&
    !isImageChooserSelectManyQuestion(question) &&
    !isImageChooserRatingQuestion(question) &&
    !isRankOrderQuestion(question) &&
    !isConstantSumQuestion(question) &&
    !isDragDropQuestion(question) &&
    !isStaticContentQuestion(question) &&
    !isConjointQuestion(question) &&
    question.options.length > 0
  );
}

function cloneQuestionForCopy(question: SurveyQuestion): SurveyQuestion {
  const ts = Date.now();
  return {
    ...question,
    id: `q-copy-${ts}`,
    options: question.options.map((option, index) => ({
      ...option,
      id: `opt-${ts}-${index}`,
    })),
    ...(question.matrix ? { matrix: cloneMatrix(question.matrix) } : {}),
    ...(question.nps ? { nps: { ...question.nps } } : {}),
    ...(question.vanWestendorp
      ? {
          vanWestendorp: {
            priceLabel: question.vanWestendorp.priceLabel,
            rows: question.vanWestendorp.rows.map((row) => ({ ...row })),
          },
        }
      : {}),
    ...(question.conjoint ? { conjoint: cloneConjointData(question.conjoint) } : {}),
    ...(question.lookupTable ? { lookupTable: { ...question.lookupTable } } : {}),
    ...(question.smileyRating
      ? {
          smileyRating: {
            options: question.smileyRating.options.map((option, index) => ({
              ...option,
              id: `smiley-opt-${ts}-${index + 1}`,
            })),
          },
        }
      : {}),
    ...(question.thumbsUpDown
      ? {
          thumbsUpDown: {
            choices: question.thumbsUpDown.choices.map((choice, index) => ({
              ...choice,
              id: `thumbs-choice-${ts}-${index + 1}`,
            })),
          },
        }
      : {}),
    ...(question.extractionSource ? { extractionSource: { ...question.extractionSource } } : {}),
  };
}

function insertQuestionAtIndex(
  questions: SurveyQuestion[],
  insertIndex: number,
  newQuestion: SurveyQuestion
): SurveyQuestion[] {
  const next = [...questions];
  const index = Math.max(0, Math.min(insertIndex, next.length));
  next.splice(index, 0, newQuestion);
  return next;
}

function replaceFirstQuestionInList(
  questions: SurveyQuestion[],
  replacement: SurveyQuestion
): SurveyQuestion[] {
  if (questions.length === 0) {
    return [{ ...replacement, code: 'Q1', number: 1 }];
  }
  const first = questions[0];
  return [
    {
      ...replacement,
      id: first.id,
      code: 'Q1',
      number: 1,
    },
    ...questions.slice(1),
  ];
}

function applyFirstQuestionUpdate(
  sections: SurveySection[],
  newQuestion: SurveyQuestion
): SurveySection[] {
  return sections.map((section, sectionIndex) => {
    if (sectionIndex !== 0) return section;
    return {
      ...section,
      questions: replaceFirstQuestionInList(section.questions, newQuestion),
    };
  });
}

function nextQuestionNumber(questions: SurveyQuestion[]): number {
  return questions.reduce((max, question) => Math.max(max, question.number), 0) + 1;
}

function isOtherOptionLabel(label: string): boolean {
  return /^other$/i.test(label.trim());
}

function isNotApplicableOptionLabel(label: string): boolean {
  return /^(na|n\/a|not applicable)$/i.test(label.trim());
}

function questionHasOtherOption(question: SurveyQuestion): boolean {
  return question.options.some((option) => isOtherOptionLabel(option.label));
}

function questionHasNotApplicableOption(question: SurveyQuestion): boolean {
  return question.options.some((option) => isNotApplicableOptionLabel(option.label));
}

function countBulkEditOptions(
  labels: string[],
  otherOption: boolean,
  notApplicableOption: boolean
): number {
  const parsed = parseBulkEditOptionLines(labels);
  let count = parsed.length;
  if (otherOption && !parsed.some((line) => isOtherOptionLabel(line.label))) count += 1;
  if (notApplicableOption && !parsed.some((line) => isNotApplicableOptionLabel(line.label))) {
    count += 1;
  }
  return count;
}

function applyBulkEditToQuestion(
  question: SurveyQuestion,
  payload: {
    optionLabels: string[];
    otherOption: boolean;
    notApplicableOption: boolean;
  },
  convertToLookupTable: boolean
): SurveyQuestion {
  const options = applyBulkOptionLabels(
    question.options,
    payload.optionLabels,
    payload.otherOption,
    payload.notApplicableOption
  );

  if (!convertToLookupTable) {
    return { ...question, options };
  }

  const firstOptionLabel = plainTextFromRichValue(options[0]?.label ?? '');

  return {
    ...question,
    kind: 'lookup-table',
    addQuestionTypeId: 'lookup-table',
    options,
    lookupTable: { selectedValue: firstOptionLabel },
  };
}

function applyBulkOptionLabels(
  existing: SurveyQuestionOption[],
  labels: string[],
  otherOption: boolean,
  notApplicableOption: boolean
): SurveyQuestionOption[] {
  const parsed = parseBulkEditOptionLines(labels);
  if (otherOption && !parsed.some((line) => isOtherOptionLabel(line.label))) {
    parsed.push({ label: 'Other' });
  }
  if (notApplicableOption && !parsed.some((line) => isNotApplicableOptionLabel(line.label))) {
    parsed.push({ label: 'NA' });
  }

  return parsed.map((line, index) => {
    const previous = existing[index];
    const nextGroup = line.groupLabel?.trim() || undefined;
    if (previous) {
      return {
        ...previous,
        label: line.label,
        groupLabel: nextGroup,
      };
    }
    return {
      id: `opt-${Date.now()}-${index}`,
      label: line.label,
      groupLabel: nextGroup,
    };
  });
}

function stopQuestionEvent(event: SyntheticEvent): void {
  event.stopPropagation();
}

function QuestionCodeField({
  sectionId,
  question,
  onCodeChange,
}: {
  sectionId: string;
  question: SurveyQuestion;
  onCodeChange: (sectionId: string, questionId: string, code: string) => void;
}) {
  return (
    <div className={styles.questionCodeGutter}>
      <input
        type="text"
        className={styles.questionCodeInput}
        value={question.code}
        aria-label="Question code"
        onChange={(event) => onCodeChange(sectionId, question.id, event.target.value)}
        onBlur={() => {
          if (!question.code.trim()) {
            onCodeChange(sectionId, question.id, `Q${question.number}`);
          }
        }}
        onClick={(event) => event.stopPropagation()}
      />
    </div>
  );
}

function SectionBlockBar({
  title,
  bulkEditModeEnabled,
  sectionChecked,
  onSectionCheckChange,
  showOptions,
  loopingActive = false,
  onAction,
  heading = false,
}: {
  title: string;
  bulkEditModeEnabled: boolean;
  sectionChecked: boolean;
  onSectionCheckChange: (checked: boolean) => void;
  showOptions: boolean;
  loopingActive?: boolean;
  onAction: (action: SectionBlockMenuAction) => void;
  heading?: boolean;
}) {
  return (
    <div className={styles.sectionBar}>
      <div className={styles.sectionHeaderMain}>
        {bulkEditModeEnabled ? (
          <WuCheckbox
            checked={sectionChecked}
            onChange={onSectionCheckChange}
            aria-label={`Select ${title}`}
          />
        ) : null}
        {heading ? (
          <h2 className={styles.sectionTitle}>{title}</h2>
        ) : (
          <span className={styles.sectionTitle}>{title}</span>
        )}
      </div>
      {showOptions ? (
        <div className={styles.sectionBarActions}>
          {loopingActive ? (
            <WuTooltip content="Looping" position="bottom">
              <button
                type="button"
                className={styles.sectionLoopingBtn}
                aria-label={`Edit looping for ${title}`}
                onClick={() => onAction('looping')}
              >
                <span className="wm-autorenew" aria-hidden />
              </button>
            </WuTooltip>
          ) : null}
          <button
            type="button"
            className={styles.sectionCollapseBtn}
            aria-label={`Reorder ${title}`}
            onClick={() => onAction('reorder')}
          >
            <span className="wm-unfold-more" aria-hidden />
          </button>
          <SectionBlockOptionsButton sectionTitle={title} onAction={onAction} />
        </div>
      ) : null}
    </div>
  );
}

function BlockEmptyState({
  sectionId,
  excludeTypeIds,
  onSelect,
  onBuildWithAi,
}: {
  sectionId: string;
  excludeTypeIds?: string[];
  onSelect: (
    sectionId: string,
    insertIndex: number,
    category: string,
    typeLabel: string,
    typeId: string
  ) => void;
  onBuildWithAi: () => void;
}) {
  return (
    <div className={styles.blockEmptyState}>
      <p className={styles.blockEmptyMessage}>This block doesn&apos;t have any questions yet</p>
      <AddQuestionMenu
        excludeTypeIds={excludeTypeIds}
        onSelect={(category, typeLabel, typeId) =>
          onSelect(sectionId, 0, category, typeLabel, typeId)
        }
      />
      <button type="button" className={styles.blockEmptyAiBtn} onClick={onBuildWithAi}>
        Build with QuestionPro AI
      </button>
    </div>
  );
}

function AddQuestionToolbar({
  sectionId,
  insertIndex,
  hasPageBreak,
  excludeTypeIds,
  onSelect,
  onPageControl,
  onTogglePageBreak,
}: {
  sectionId: string;
  /** Position in the section's question list where the new question is inserted. */
  insertIndex: number;
  hasPageBreak: boolean;
  excludeTypeIds?: string[];
  onSelect: (
    sectionId: string,
    insertIndex: number,
    category: string,
    typeLabel: string,
    typeId: string
  ) => void;
  onPageControl: (action: string) => void;
  onTogglePageBreak: () => void;
}) {
  return (
    <div className={styles.addQuestionToolbar}>
      <div className={styles.addQuestionToolbarCenter}>
        <AddQuestionMenu
          excludeTypeIds={excludeTypeIds}
          onSelect={(category, typeLabel, typeId) =>
            onSelect(sectionId, insertIndex, category, typeLabel, typeId)
          }
        />
      </div>
      <div className={styles.addQuestionToolbarRight}>
        <button
          type="button"
          className={styles.pageBreakBtn}
          onClick={onTogglePageBreak}
        >
          {hasPageBreak ? 'Remove Page Break' : 'Add Page Break'}
        </button>
        <button
          type="button"
          className={styles.pageBreakBtn}
          onClick={() => onPageControl('Remove Separator')}
        >
          Remove Separator
        </button>
        <button
          type="button"
          className={styles.pageBreakBtn}
          onClick={() => onPageControl('Split Block')}
        >
          Split Block
        </button>
      </div>
    </div>
  );
}

function QuestionRow({
  question,
  sectionId,
  showHideOptionsApplied,
  dynamicTextCommentsApplied,
  dynamicTextEnabledByOptionId,
  extractionApplied,
  quotaControlApplied,
  quotaOptionLabels,
  extractionOptionLabels,
  extractionSource,
  onModifyExtraction,
  onExtractionSourceClick,
  onAction,
  onOpenLogic,
  onOpenSettings,
  onOpenValidation,
  onMenuAction,
  onQuestionTextChange,
  onOptionLabelChange,
  linkedCommunity,
  hasDeepDiveAttached = false,
}: {
  question: SurveyQuestion;
  sectionId: string;
  showHideOptionsApplied: boolean;
  dynamicTextCommentsApplied: boolean;
  dynamicTextEnabledByOptionId: Record<string, boolean>;
  extractionApplied: boolean;
  quotaControlApplied: boolean;
  quotaOptionLabels: Record<string, string>;
  extractionOptionLabels: Record<string, string>;
  extractionSource?: SurveyQuestionExtractionSource;
  onModifyExtraction?: () => void;
  onExtractionSourceClick?: () => void;
  onAction: (label: string) => void;
  onMenuAction: (action: QuestionMenuAction) => void;
  onOpenLogic: () => void;
  onOpenSettings: () => void;
  onOpenValidation: () => void;
  onQuestionTextChange: (sectionId: string, questionId: string, text: string) => void;
  onOptionLabelChange: (
    sectionId: string,
    questionId: string,
    optionId: string,
    label: string
  ) => void;
  linkedCommunity?: LinkedCommunityDisplay | null;
  hasDeepDiveAttached?: boolean;
}) {
  return (
    <article className={styles.questionRow}>
      <div className={styles.questionRowMain}>
        <div className={styles.questionBody}>
          {linkedCommunity ? <LinkedCommunityBanner link={linkedCommunity} /> : null}
          <div className={styles.questionTextWrap}>
            {question.required ? <span className={styles.required}>*</span> : null}
            <div className={styles.questionTextMain}>
              <QuestionRichTextField
                value={question.text}
                onChange={(text) => onQuestionTextChange(sectionId, question.id, text)}
                ariaLabel="Question text"
                placeholder="Enter question text"
                onPointerDown={stopQuestionEvent}
              />
            </div>
          </div>
          {extractionSource && onModifyExtraction && onExtractionSourceClick ? (
            <ExtractedQuestionBanner
              extractionSource={extractionSource}
              onModifyExtraction={onModifyExtraction}
              onSourceClick={onExtractionSourceClick}
            />
          ) : null}
          <ul className={styles.options}>
            {question.options.map((option) => {
              const quotaLabel = quotaOptionLabels[option.id];
              const extractionLabel = extractionOptionLabels[option.id];
              return (
              <li
                key={option.id}
                className={styles.optionItem}
              >
                <input
                  type="radio"
                  className={styles.optionRadio}
                  name={question.id}
                  disabled
                  aria-label={`${plainTextFromRichValue(option.label)} radio`}
                />
                <div className={styles.optionMain}>
                  <QuestionRichTextField
                    variant="option"
                    value={option.label}
                    onChange={(label) =>
                      onOptionLabelChange(sectionId, question.id, option.id, label)
                    }
                    ariaLabel="Answer option"
                    placeholder="Option"
                    onPointerDown={stopQuestionEvent}
                  />
                  {dynamicTextEnabledByOptionId[option.id] ? (
                    <DynamicTextCommentsOptionIcon />
                  ) : null}
                  {extractionLabel ? (
                    <ExtractionOptionTag label={extractionLabel} />
                  ) : null}
                  {quotaLabel ? <QuotaControlOptionTag label={quotaLabel} /> : null}
                </div>
                {!quotaLabel && !extractionLabel && option.logicLabel ? (
                  <span className={styles.logicTag}>
                    <span className="wm-call-split" aria-hidden />
                    {option.logicLabel}
                  </span>
                ) : null}
              </li>
            );
            })}
          </ul>
        </div>
        <QuestionWorkspaceActions
          question={question}
          onAction={onAction}
          onOpenLogic={onOpenLogic}
          onOpenSettings={onOpenSettings}
          onOpenValidation={onOpenValidation}
          onMenuAction={onMenuAction}
          showDeepDiveAttached={hasDeepDiveAttached}
          className={styles.questionActions}
          menuBtnClassName={styles.menuBtn}
        />
      </div>
      <QuestionWorkspaceFooter
        showHideOptionsApplied={showHideOptionsApplied}
        dynamicTextCommentsApplied={dynamicTextCommentsApplied}
        extractionApplied={extractionApplied}
        quotaControlApplied={quotaControlApplied}
        className={styles.questionRowFooter}
      />
    </article>
  );
}

function SelectOneQuestionRow({
  question,
  sectionId,
  showHideOptionsApplied,
  dynamicTextCommentsApplied,
  dynamicTextEnabledByOptionId,
  extractionApplied,
  quotaControlApplied,
  quotaOptionLabels,
  extractionOptionLabels,
  extractionSource,
  onModifyExtraction,
  onExtractionSourceClick,
  onAction,
  onOpenLogic,
  onOpenSettings,
  onOpenValidation,
  onMenuAction,
  onAddOption,
  onBulkEdit,
  onQuestionTextChange,
  onOptionLabelChange,
  onOptionMenuAction,
  onOpenGroupEditor,
  onReorderOptions,
  linkedCommunity,
  hasDeepDiveAttached = false,
}: {
  question: SurveyQuestion;
  sectionId: string;
  showHideOptionsApplied: boolean;
  dynamicTextCommentsApplied: boolean;
  dynamicTextEnabledByOptionId: Record<string, boolean>;
  extractionApplied: boolean;
  quotaControlApplied: boolean;
  quotaOptionLabels: Record<string, string>;
  extractionOptionLabels: Record<string, string>;
  extractionSource?: SurveyQuestionExtractionSource;
  onModifyExtraction?: () => void;
  onExtractionSourceClick?: () => void;
  onAction: (label: string) => void;
  onMenuAction: (action: QuestionMenuAction) => void;
  onOpenLogic: () => void;
  onOpenSettings: () => void;
  onOpenValidation: () => void;
  onAddOption: (
    sectionId: string,
    questionId: string,
    kind?: 'option' | 'other' | 'na'
  ) => void;
  onBulkEdit: (sectionId: string, questionId: string) => void;
  onQuestionTextChange: (sectionId: string, questionId: string, text: string) => void;
  onOptionLabelChange: (
    sectionId: string,
    questionId: string,
    optionId: string,
    label: string
  ) => void;
  onOptionMenuAction: (
    sectionId: string,
    questionId: string,
    optionId: string,
    action: AnswerOptionMenuAction,
    payload?: { groupLabel?: string }
  ) => void;
  onOpenGroupEditor: (sectionId: string, questionId: string) => void;
  onReorderOptions: (
    sectionId: string,
    questionId: string,
    options: SurveyQuestionOption[]
  ) => void;
  linkedCommunity?: LinkedCommunityDisplay | null;
  hasDeepDiveAttached?: boolean;
}) {
  const availableGroups = uniqueOptionGroupLabels(question.options);
  const reorder = useAnswerOptionReorder(question.options, (next) =>
    onReorderOptions(sectionId, question.id, next)
  );

  return (
    <article className={styles.selectManyBlock}>
      <div className={styles.selectManyCard}>
        <div className={styles.selectManyCardInner}>
          <div className={styles.selectManyTopBar}>
            <span className={styles.selectManyTopSpacer} aria-hidden />
            <QuestionWorkspaceActions
              question={question}
              onAction={onAction}
              onOpenLogic={onOpenLogic}
              onOpenSettings={onOpenSettings}
              onOpenValidation={onOpenValidation}
              onMenuAction={onMenuAction}
              showDeepDiveAttached={hasDeepDiveAttached}
              menuBtnClassName={styles.menuBtn}
            />
          </div>
          {linkedCommunity ? <LinkedCommunityBanner link={linkedCommunity} /> : null}
          <div className={styles.selectManyQuestionTextWrap}>
            {question.required ? <span className={styles.required}>*</span> : null}
            <div className={styles.questionTextMain}>
              <QuestionRichTextField
                value={question.text}
                onChange={(text) => onQuestionTextChange(sectionId, question.id, text)}
                ariaLabel="Question text"
                placeholder="Enter question text"
                onPointerDown={stopQuestionEvent}
              />
            </div>
          </div>
          {extractionSource && onModifyExtraction && onExtractionSourceClick ? (
            <ExtractedQuestionBanner
              extractionSource={extractionSource}
              onModifyExtraction={onModifyExtraction}
              onSourceClick={onExtractionSourceClick}
            />
          ) : null}
          <ul className={styles.selectManyOptions}>
            {question.options.map((option, optionIndex) => {
              const quotaLabel = quotaOptionLabels[option.id];
              const extractionLabel = extractionOptionLabels[option.id];
              const dynamicCommentEnabled = Boolean(
                dynamicTextEnabledByOptionId[option.id]
              );
              const groupLabel = option.groupLabel?.trim();
              const previousGroup =
                question.options[optionIndex - 1]?.groupLabel?.trim() || undefined;
              const nextGroup =
                question.options[optionIndex + 1]?.groupLabel?.trim() || undefined;
              const showGroupHeader = Boolean(groupLabel && groupLabel !== previousGroup);
              const inGroup = Boolean(groupLabel);
              const isGroupEnd = Boolean(groupLabel && groupLabel !== nextGroup);
              return (
              <Fragment key={option.id}>
                {showGroupHeader ? (
                  <li
                    className={`${styles.optionGroupHeaderItem} ${
                      reorder.isIndexDragging(optionIndex) ? styles.optionDragging : ''
                    } ${
                      reorder.isDropTarget(optionIndex) ? styles.optionDropTarget : ''
                    }`}
                    draggable
                    onDragStart={(event) =>
                      reorder.handleDragStart(event, optionIndex, true)
                    }
                    onDragEnd={reorder.clearDrag}
                    onDragOver={(event) => reorder.handleDragOver(event, optionIndex)}
                    onDrop={(event) => reorder.handleDrop(event, optionIndex)}
                  >
                    <span
                      className={`wm-drag-indicator ${styles.optionDragHandle}`}
                      aria-hidden
                    />
                    <div className={styles.optionGroupHeader}>{groupLabel}</div>
                  </li>
                ) : null}
                <li
                  className={`${styles.selectManyOptionItem} ${
                    inGroup ? styles.selectManyOptionItemGrouped : ''
                  } ${isGroupEnd ? styles.selectManyOptionItemGroupEnd : ''} ${
                    reorder.isIndexDragging(optionIndex) ? styles.optionDragging : ''
                  } ${
                    reorder.isDropTarget(optionIndex) ? styles.optionDropTarget : ''
                  }`}
                  draggable
                  onDragStart={(event) =>
                    reorder.handleDragStart(event, optionIndex, false)
                  }
                  onDragEnd={reorder.clearDrag}
                  onDragOver={(event) => reorder.handleDragOver(event, optionIndex)}
                  onDrop={(event) => reorder.handleDrop(event, optionIndex)}
                >
                  <span
                    className={`wm-drag-indicator ${styles.optionDragHandle}`}
                    aria-hidden
                  />
                  <span className={styles.selectOneOptionRadio}>
                    <input
                      type="radio"
                      className={styles.optionRadio}
                      disabled
                      name={question.id}
                      aria-label={`${plainTextFromRichValue(option.label)} radio`}
                    />
                  </span>
                  <div className={styles.selectManyOptionMain}>
                    {dynamicCommentEnabled ? <DynamicTextCommentsOptionIcon /> : null}
                    <div className={styles.selectManyOptionEditor}>
                      <QuestionRichTextField
                        variant="option"
                        value={option.label}
                        onChange={(label) =>
                          onOptionLabelChange(sectionId, question.id, option.id, label)
                        }
                        ariaLabel="Answer option"
                        placeholder="Option"
                        onPointerDown={stopQuestionEvent}
                      />
                    </div>
                    <div
                      className={styles.selectManyOptionMenuWrap}
                      onClick={stopQuestionEvent}
                      onPointerDown={stopQuestionEvent}
                    >
                      <AnswerOptionMenu
                        defaultSelected={Boolean(option.defaultSelected)}
                        dynamicCommentEnabled={dynamicCommentEnabled}
                        currentGroupLabel={groupLabel}
                        availableGroups={availableGroups}
                        onAction={(action, payload) =>
                          onOptionMenuAction(
                            sectionId,
                            question.id,
                            option.id,
                            action,
                            payload
                          )
                        }
                        triggerClassName={`${answerMenuStyles.menuBtn} ${styles.selectManyOptionMenuBtn}`}
                      />
                    </div>
                    {extractionLabel ? (
                      <ExtractionOptionTag label={extractionLabel} />
                    ) : null}
                    {quotaLabel ? <QuotaControlOptionTag label={quotaLabel} /> : null}
                  </div>
                </li>
              </Fragment>
            );
            })}
          </ul>
          <div
            className={styles.selectManyOptionTools}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <AddOptionHoverControl
              onAddOption={() => onAddOption(sectionId, question.id, 'option')}
              onAddOther={() => onAddOption(sectionId, question.id, 'other')}
              onAddNa={() => onAddOption(sectionId, question.id, 'na')}
              hasOther={questionHasOtherOption(question)}
              hasNa={questionHasNotApplicableOption(question)}
            />
            <span className={styles.selectManyOptionToolsSpacer} aria-hidden />
            <button
              type="button"
              className={styles.bulkEditLink}
              onClick={(event) => {
                event.stopPropagation();
                onOpenGroupEditor(sectionId, question.id);
              }}
            >
              Group Options
            </button>
            <button
              type="button"
              className={styles.bulkEditLink}
              onClick={(event) => {
                event.stopPropagation();
                onBulkEdit(sectionId, question.id);
              }}
            >
              Bulk Edit
            </button>
          </div>
        </div>
        <QuestionWorkspaceFooter
          showHideOptionsApplied={showHideOptionsApplied}
          dynamicTextCommentsApplied={dynamicTextCommentsApplied}
          extractionApplied={extractionApplied}
          quotaControlApplied={quotaControlApplied}
          className={styles.selectManyFooter}
        />
      </div>
    </article>
  );
}

function SelectManyQuestionRow({
  question,
  sectionId,
  showHideOptionsApplied,
  dynamicTextCommentsApplied,
  dynamicTextEnabledByOptionId,
  extractionApplied,
  quotaControlApplied,
  quotaOptionLabels,
  extractionOptionLabels,
  extractionSource,
  onModifyExtraction,
  onExtractionSourceClick,
  onAction,
  onOpenLogic,
  onOpenSettings,
  onMenuAction,
  onAddOption,
  onBulkEdit,
  onQuestionTextChange,
  onOptionLabelChange,
  onOptionMenuAction,
  onOpenGroupEditor,
  onReorderOptions,
  linkedCommunity,
  hasDeepDiveAttached = false,
}: {
  question: SurveyQuestion;
  sectionId: string;
  showHideOptionsApplied: boolean;
  dynamicTextCommentsApplied: boolean;
  dynamicTextEnabledByOptionId: Record<string, boolean>;
  extractionApplied: boolean;
  quotaControlApplied: boolean;
  quotaOptionLabels: Record<string, string>;
  extractionOptionLabels: Record<string, string>;
  extractionSource?: SurveyQuestionExtractionSource;
  onModifyExtraction?: () => void;
  onExtractionSourceClick?: () => void;
  onAction: (label: string) => void;
  onMenuAction: (action: QuestionMenuAction) => void;
  onOpenLogic: () => void;
  onOpenSettings: () => void;
  onAddOption: (
    sectionId: string,
    questionId: string,
    kind?: 'option' | 'other' | 'na'
  ) => void;
  onBulkEdit: (sectionId: string, questionId: string) => void;
  onQuestionTextChange: (sectionId: string, questionId: string, text: string) => void;
  onOptionLabelChange: (
    sectionId: string,
    questionId: string,
    optionId: string,
    label: string
  ) => void;
  onOptionMenuAction: (
    sectionId: string,
    questionId: string,
    optionId: string,
    action: AnswerOptionMenuAction,
    payload?: { groupLabel?: string }
  ) => void;
  onOpenGroupEditor: (sectionId: string, questionId: string) => void;
  onReorderOptions: (
    sectionId: string,
    questionId: string,
    options: SurveyQuestionOption[]
  ) => void;
  linkedCommunity?: LinkedCommunityDisplay | null;
  hasDeepDiveAttached?: boolean;
}) {
  const availableGroups = uniqueOptionGroupLabels(question.options);
  const reorder = useAnswerOptionReorder(question.options, (next) =>
    onReorderOptions(sectionId, question.id, next)
  );

  return (
    <article className={styles.selectManyBlock}>
      <div className={styles.selectManyCard}>
        <div className={styles.selectManyCardInner}>
          <div className={styles.selectManyTopBar}>
            <span className={styles.selectManyTopSpacer} aria-hidden />
            <QuestionWorkspaceActions
              question={question}
              onAction={onAction}
              onOpenLogic={onOpenLogic}
              onOpenSettings={onOpenSettings}
              onMenuAction={onMenuAction}
              showDeepDiveAttached={hasDeepDiveAttached}
              menuBtnClassName={styles.menuBtn}
            />
          </div>
          {linkedCommunity ? <LinkedCommunityBanner link={linkedCommunity} /> : null}
          <div className={styles.selectManyQuestionTextWrap}>
            {question.required ? <span className={styles.required}>*</span> : null}
            <div className={styles.questionTextMain}>
              <QuestionRichTextField
                value={question.text}
                onChange={(text) => onQuestionTextChange(sectionId, question.id, text)}
                ariaLabel="Question text"
                placeholder="Enter question text"
                onPointerDown={stopQuestionEvent}
              />
            </div>
          </div>
          {extractionSource && onModifyExtraction && onExtractionSourceClick ? (
            <ExtractedQuestionBanner
              extractionSource={extractionSource}
              onModifyExtraction={onModifyExtraction}
              onSourceClick={onExtractionSourceClick}
            />
          ) : null}
          <ul className={styles.selectManyOptions}>
            {question.options.map((option, optionIndex) => {
              const quotaLabel = quotaOptionLabels[option.id];
              const extractionLabel = extractionOptionLabels[option.id];
              const dynamicCommentEnabled = Boolean(
                dynamicTextEnabledByOptionId[option.id]
              );
              const groupLabel = option.groupLabel?.trim();
              const previousGroup =
                question.options[optionIndex - 1]?.groupLabel?.trim() || undefined;
              const nextGroup =
                question.options[optionIndex + 1]?.groupLabel?.trim() || undefined;
              const showGroupHeader = Boolean(groupLabel && groupLabel !== previousGroup);
              const inGroup = Boolean(groupLabel);
              const isGroupEnd = Boolean(groupLabel && groupLabel !== nextGroup);
              return (
              <Fragment key={option.id}>
                {showGroupHeader ? (
                  <li
                    className={`${styles.optionGroupHeaderItem} ${
                      reorder.isIndexDragging(optionIndex) ? styles.optionDragging : ''
                    } ${
                      reorder.isDropTarget(optionIndex) ? styles.optionDropTarget : ''
                    }`}
                    draggable
                    onDragStart={(event) =>
                      reorder.handleDragStart(event, optionIndex, true)
                    }
                    onDragEnd={reorder.clearDrag}
                    onDragOver={(event) => reorder.handleDragOver(event, optionIndex)}
                    onDrop={(event) => reorder.handleDrop(event, optionIndex)}
                  >
                    <span
                      className={`wm-drag-indicator ${styles.optionDragHandle}`}
                      aria-hidden
                    />
                    <div className={styles.optionGroupHeader}>{groupLabel}</div>
                  </li>
                ) : null}
                <li
                  className={`${styles.selectManyOptionItem} ${
                    inGroup ? styles.selectManyOptionItemGrouped : ''
                  } ${isGroupEnd ? styles.selectManyOptionItemGroupEnd : ''} ${
                    reorder.isIndexDragging(optionIndex) ? styles.optionDragging : ''
                  } ${
                    reorder.isDropTarget(optionIndex) ? styles.optionDropTarget : ''
                  }`}
                  draggable
                  onDragStart={(event) =>
                    reorder.handleDragStart(event, optionIndex, false)
                  }
                  onDragEnd={reorder.clearDrag}
                  onDragOver={(event) => reorder.handleDragOver(event, optionIndex)}
                  onDrop={(event) => reorder.handleDrop(event, optionIndex)}
                >
                  <span
                    className={`wm-drag-indicator ${styles.optionDragHandle}`}
                    aria-hidden
                  />
                  <span className={styles.selectManyOptionCheckbox}>
                    <input
                      type={option.exclusive ? 'radio' : 'checkbox'}
                      disabled
                      name={
                        option.exclusive
                          ? `${question.id}-exclusive`
                          : `${question.id}-${option.id}`
                      }
                      aria-label={`${plainTextFromRichValue(option.label)} ${
                        option.exclusive ? 'radio' : 'checkbox'
                      }`}
                    />
                  </span>
                  <div className={styles.selectManyOptionMain}>
                    {dynamicCommentEnabled ? <DynamicTextCommentsOptionIcon /> : null}
                    <div className={styles.selectManyOptionEditor}>
                      <QuestionRichTextField
                        variant="option"
                        value={option.label}
                        onChange={(label) =>
                          onOptionLabelChange(sectionId, question.id, option.id, label)
                        }
                        ariaLabel="Answer option"
                        placeholder="Option"
                        onPointerDown={stopQuestionEvent}
                      />
                    </div>
                    <div
                      className={styles.selectManyOptionMenuWrap}
                      onClick={stopQuestionEvent}
                      onPointerDown={stopQuestionEvent}
                    >
                      <AnswerOptionMenu
                        defaultSelected={Boolean(option.defaultSelected)}
                        exclusive={Boolean(option.exclusive)}
                        showExclusive
                        dynamicCommentEnabled={dynamicCommentEnabled}
                        currentGroupLabel={groupLabel}
                        availableGroups={availableGroups}
                        onAction={(action, payload) =>
                          onOptionMenuAction(
                            sectionId,
                            question.id,
                            option.id,
                            action,
                            payload
                          )
                        }
                        triggerClassName={`${answerMenuStyles.menuBtn} ${styles.selectManyOptionMenuBtn}`}
                      />
                    </div>
                    {extractionLabel ? (
                      <ExtractionOptionTag label={extractionLabel} />
                    ) : null}
                    {quotaLabel ? <QuotaControlOptionTag label={quotaLabel} /> : null}
                  </div>
                </li>
              </Fragment>
            );
            })}
          </ul>
          <div
            className={styles.selectManyOptionTools}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          >
            <AddOptionHoverControl
              onAddOption={() => onAddOption(sectionId, question.id, 'option')}
              onAddOther={() => onAddOption(sectionId, question.id, 'other')}
              onAddNa={() => onAddOption(sectionId, question.id, 'na')}
              hasOther={questionHasOtherOption(question)}
              hasNa={questionHasNotApplicableOption(question)}
            />
            <span className={styles.selectManyOptionToolsSpacer} aria-hidden />
            <button
              type="button"
              className={styles.bulkEditLink}
              onClick={(event) => {
                event.stopPropagation();
                onOpenGroupEditor(sectionId, question.id);
              }}
            >
              Group Options
            </button>
            <button
              type="button"
              className={styles.bulkEditLink}
              onClick={(event) => {
                event.stopPropagation();
                onBulkEdit(sectionId, question.id);
              }}
            >
              Bulk Edit
            </button>
          </div>
        </div>
        <QuestionWorkspaceFooter
          showHideOptionsApplied={showHideOptionsApplied}
          dynamicTextCommentsApplied={dynamicTextCommentsApplied}
          extractionApplied={extractionApplied}
          quotaControlApplied={quotaControlApplied}
          className={styles.selectManyFooter}
        />
      </div>
    </article>
  );
}

export function SurveyEditorCanvas({ detail }: SurveyEditorCanvasProps) {
  const { showToast } = useWuShowToast();
  const {
    bulkEditModeEnabled,
    selectAll,
    setSelectAll,
    setBulkEditQuestionCounts,
  } = useSurveyEditorBulkEdit();
  const {
    setWorkspaceSections,
    setWorkspaceLogic,
    registerRemoveQuestions,
    registerClearShowHideLogic,
    registerUpdateQuestionCodes,
  } = useSurveyWorkspaceSections();
  const blankSurveyDraftEpoch =
    detail.survey.id === NEW_BLANK_SURVEY_ID ? (readBlankSurveyDraft()?.createdAt ?? '') : '';
  // Scope blank-survey storage by draft timestamp so each "from scratch" create starts empty.
  const sectionsStorageKey = useMemo(() => {
    const base = getSurveyEditorSectionsStorageKey(detail.survey.id);
    if (detail.survey.id === NEW_BLANK_SURVEY_ID && blankSurveyDraftEpoch) {
      return `${base}:${blankSurveyDraftEpoch}`;
    }
    return base;
  }, [detail.survey.id, blankSurveyDraftEpoch]);
  const seededSections = useMemo(
    () => normalizeSurveyEditorSections(cloneSections(detail.sections), detail.survey.id),
    [detail.sections, detail.survey.id]
  );
  const [sections, setSections] = usePersistedState<SurveySection[]>(
    sectionsStorageKey,
    seededSections
  );
  const sectionsMigratedRef = useRef(false);

  useEffect(() => {
    if (detail.survey.id === NEW_BLANK_SURVEY_ID) return;
    if (sectionsMigratedRef.current) return;
    sectionsMigratedRef.current = true;

    const migrationFlag = getSurveyEditorSectionsMigrationFlag(detail.survey.id);
    if (!readPersistedSurveyEditorValue<boolean>(migrationFlag)) {
      const legacySections = readPersistedSurveyEditorValue<SurveySection[]>(
        getLegacySurveyEditorSectionsStorageKey(detail.survey.id)
      );

      if (legacySections) {
        setSections(migrateLegacyDeepDiveSurveySections(legacySections, detail.survey.id));
      } else {
        setSections((prev) => {
          const normalized = normalizeSurveyEditorSections(prev, detail.survey.id);
          return normalized === prev ? prev : normalized;
        });
      }

      writePersistedSurveyEditorFlag(migrationFlag);
      return;
    }

    setSections((prev) => {
      const normalized = normalizeSurveyEditorSections(prev, detail.survey.id);
      return normalized === prev ? prev : normalized;
    });
  }, [detail.survey.id, setSections]);

  // Opinium seed must win over empty/stale localStorage (common after early blank visits).
  useEffect(() => {
    if (detail.survey.id !== OPINIUM_SURVEY_ID) return;
    const questionCount = sections.reduce(
      (total, section) => total + (section.questions?.length ?? 0),
      0
    );
    if (questionCount > 0) return;
    setSections(
      normalizeSurveyEditorSections(createOpiniumSurveySections(), detail.survey.id)
    );
  }, [detail.survey.id, sections, setSections]);
  const [selectedQuestionKey, setSelectedQuestionKey] = useState<string | null>(null);
  const [checkedQuestionKeys, setCheckedQuestionKeys] = useState<Record<string, boolean>>({});
  const [bulkEditTarget, setBulkEditTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [assignGroupTarget, setAssignGroupTarget] = useState<{
    sectionId: string;
    questionId: string;
    focusOptionId: string;
    groupLabel?: string;
  } | null>(null);
  const [logicTarget, setLogicTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [settingsTarget, setSettingsTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [questionSettingsByKey, setQuestionSettingsByKey] = useState<
    Record<string, QuestionSettings>
  >({});
  const [logicByQuestionKey, setLogicByQuestionKey] = useState<
    Record<string, QuestionLogicState>
  >({});
  const [validationByQuestionKey, setValidationByQuestionKey] = useState<
    Record<string, QuestionValidationState>
  >({});
  const [validationTarget, setValidationTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [multiPointSettingsByKey, setMultiPointSettingsByKey] = useState<
    Record<string, MultiPointScalesSettings>
  >({});
  const [captchaSettingsByKey, setCaptchaSettingsByKey] = useState<
    Record<string, CaptchaSettings>
  >({});
  const [bulkEditMatrixTarget, setBulkEditMatrixTarget] = useState<{
    sectionId: string;
    questionId: string;
    target: 'rows' | 'columns';
  } | null>(null);
  const [deleteQuestionTarget, setDeleteQuestionTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [reorderTarget, setReorderTarget] = useState<{
    sectionId: string;
    questionId: string;
  } | null>(null);
  const [lookupTableBulkConversionOpen, setLookupTableBulkConversionOpen] = useState(false);
  const [surveyAgentOpen, setSurveyAgentOpen] = useState(() =>
    isClientOnlySurveyId(detail.survey.id)
  );
  const [agentSeedPrompt, setAgentSeedPrompt] = useState<string | null>(null);
  const pendingAiSectionsRef = useRef<SurveySection[] | null>(null);
  const [blockFlowOpen, setBlockFlowOpen] = useState(false);
  const [loopingSectionId, setLoopingSectionId] = useState<string | null>(null);
  const [loopingBySectionId, setLoopingBySectionId] = useState<
    Record<string, LoopingState>
  >({});
  const [lookupTableBulkConversionConflicts, setLookupTableBulkConversionConflicts] = useState<
    LookupTableConversionLogicConflict[]
  >([]);
  const [pendingLookupTableBulkConversion, setPendingLookupTableBulkConversion] = useState<{
    sectionId: string;
    questionId: string;
    payload: {
      optionLabels: string[];
      otherOption: boolean;
      notApplicableOption: boolean;
    };
  } | null>(null);
  const [pageBreakBySlotKey, setPageBreakBySlotKey] = useState<Record<string, boolean>>({});
  const pendingScrollQuestionRef = useRef<{ sectionId: string; questionId: string } | null>(
    null
  );
  const previewLaunchGuardRef = useRef<{ signature: string; at: number } | null>(null);
  const toast = useCallback(
    (message: string) => {
      showToast({ message, variant: 'success' });
    },
    [showToast]
  );

  useEffect(() => {
    if (!isAiLensSurvey(detail.survey.id)) return;

    const onFocusQuestion = (event: Event) => {
      const custom = event as CustomEvent<AiLensFocusQuestionDetail>;
      const detailPayload = custom.detail;
      if (!detailPayload?.sectionId || !detailPayload?.questionId) return;

      const questionKey = `${detailPayload.sectionId}:${detailPayload.questionId}`;
      setSelectedQuestionKey(questionKey);

      window.setTimeout(() => {
        const el = document.getElementById(
          `survey-question-${detailPayload.sectionId}-${detailPayload.questionId}`
        );
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 80);

      toast(`Opened ${detailPayload.code} in survey builder`);
    };

    window.addEventListener(AI_LENS_FOCUS_QUESTION_EVENT, onFocusQuestion);
    return () => window.removeEventListener(AI_LENS_FOCUS_QUESTION_EVENT, onFocusQuestion);
  }, [detail.survey.id, toast]);

  useEffect(() => {
    setSelectedQuestionKey(null);
    setSettingsTarget(null);
    setLogicTarget(null);
    setValidationTarget(null);
    setQuestionSettingsByKey({});
    setLogicByQuestionKey({});
    setValidationByQuestionKey({});
    setMultiPointSettingsByKey({});
    setCaptchaSettingsByKey({});
    setBulkEditMatrixTarget(null);
    setDeleteQuestionTarget(null);
    setPageBreakBySlotKey({});
  }, [detail.survey.id]);

  const handleBlankResearchAgentSubmit = useCallback(
    async (prompt: string): Promise<SurveyAiGenerationResult> => {
      const generationPrompt = normalizeResearchAgentSurveyPrompt(prompt);
      if (!generationPrompt) {
        throw new Error('Enter a prompt to continue');
      }

      const languageLabel = getSurveyCreationLanguageLabel(DEFAULT_SURVEY_CREATION_LANGUAGE);
      const result = await requestAiSurveyGeneration(generationPrompt, languageLabel);
      if (!result.ok) {
        pendingAiSectionsRef.current = null;
        throw new Error(result.error);
      }

      const nextSections = normalizeSurveyEditorSections(
        cloneSections(generatedSurveyToSections(result.survey))
      );
      const blockCount = nextSections.length;
      const questionCount = nextSections.reduce(
        (count, section) => count + section.questions.length,
        0
      );

      pendingAiSectionsRef.current = nextSections;

      return {
        summary:
          questionCount === 1
            ? 'Your survey is ready to edit with 1 question.'
            : `Your survey is ready to edit with ${questionCount} questions.`,
        createSurveyProgress: {
          blockCount: Math.max(1, blockCount),
          questionCount: Math.max(1, questionCount),
        },
        reply: buildCreateSurveyAgentReply({
          blockCount: Math.max(1, blockCount),
          questionCount: Math.max(1, questionCount),
          appliedAt: new Date().toISOString(),
          questions: nextSections.flatMap((section) =>
            section.questions.map((question) => ({
              blockTitle: section.title,
              type:
                question.kind === 'nps'
                  ? 'NPS'
                  : question.inputKind === 'checkbox'
                    ? 'Select Many'
                    : 'Select One',
              text: plainTextFromRichValue(question.text) || question.text,
              optionLabels: question.options.map((option) =>
                plainTextFromRichValue(option.label)
              ),
            }))
          ),
        }),
      };
    },
    []
  );

  const handleBlankResearchAgentGenerated = useCallback(
    (_result: SurveyAiGenerationResult) => {
      const nextSections = pendingAiSectionsRef.current;
      if (!nextSections) return;
      pendingAiSectionsRef.current = null;

      setSections(nextSections);
      setQuestionSettingsByKey({});
      setLogicByQuestionKey({});
      setValidationByQuestionKey({});
      setMultiPointSettingsByKey({});
      setCaptchaSettingsByKey({});
      setCheckedQuestionKeys({});
      setSelectAll(false);
    },
    [
      setCaptchaSettingsByKey,
      setLogicByQuestionKey,
      setMultiPointSettingsByKey,
      setQuestionSettingsByKey,
      setSections,
      setSelectAll,
      setValidationByQuestionKey,
    ]
  );

  useEffect(() => {
    setWorkspaceSections(sections);
  }, [sections, setWorkspaceSections]);

  useEffect(() => {
    setWorkspaceLogic(logicByQuestionKey);
  }, [logicByQuestionKey, setWorkspaceLogic]);

  const totalQuestionCount = useMemo(
    () => sections.reduce((count, section) => count + section.questions.length, 0),
    [sections]
  );

  const selectedQuestionCount = useMemo(
    () => Object.values(checkedQuestionKeys).filter(Boolean).length,
    [checkedQuestionKeys]
  );

  useEffect(() => {
    setBulkEditQuestionCounts(totalQuestionCount, selectedQuestionCount);
  }, [selectedQuestionCount, setBulkEditQuestionCounts, totalQuestionCount]);

  useEffect(() => {
    if (!bulkEditModeEnabled) {
      setCheckedQuestionKeys({});
    }
  }, [bulkEditModeEnabled]);

  const prevSelectAll = useRef(selectAll);

  useEffect(() => {
    if (!bulkEditModeEnabled) {
      prevSelectAll.current = selectAll;
      return;
    }
    if (selectAll) {
      setCheckedQuestionKeys(
        Object.fromEntries(getAllQuestionKeys(sections).map((key) => [key, true]))
      );
    } else if (prevSelectAll.current) {
      setCheckedQuestionKeys({});
    }
    prevSelectAll.current = selectAll;
  }, [bulkEditModeEnabled, selectAll, sections]);

  const handleQuestionCheckChange = useCallback(
    (questionKey: string, checked: boolean) => {
      setCheckedQuestionKeys((prev) => {
        const next = { ...prev, [questionKey]: checked };
        const allKeys = getAllQuestionKeys(sections);
        const allChecked = allKeys.length > 0 && allKeys.every((key) => next[key]);
        setSelectAll(allChecked);
        return next;
      });
    },
    [sections, setSelectAll]
  );

  const handleSectionCheckChange = useCallback(
    (sectionId: string, checked: boolean) => {
      const section = sections.find((item) => item.id === sectionId);
      if (!section) return;

      setCheckedQuestionKeys((prev) => {
        const next = { ...prev };
        for (const question of section.questions) {
          next[`${sectionId}:${question.id}`] = checked;
        }
        const allKeys = getAllQuestionKeys(sections);
        const allChecked = allKeys.length > 0 && allKeys.every((key) => next[key]);
        setSelectAll(allChecked);
        return next;
      });
    },
    [sections, setSelectAll]
  );

  const isSectionChecked = useCallback(
    (section: SurveySection) => {
      if (section.questions.length === 0) return false;
      return section.questions.every(
        (question) => checkedQuestionKeys[`${section.id}:${question.id}`]
      );
    },
    [checkedQuestionKeys]
  );

  const removeQuestionsByTarget = useCallback(
    (targets: SurveyQuestionTarget[]) => {
      if (targets.length === 0) return;

      const targetKeys = new Set(
        targets.map((target) => `${target.sectionId}:${target.questionId}`)
      );
      const targetIdsBySection = new Map<string, Set<string>>();
      for (const target of targets) {
        const ids = targetIdsBySection.get(target.sectionId) ?? new Set<string>();
        ids.add(target.questionId);
        targetIdsBySection.set(target.sectionId, ids);
      }

      setSections((prev) =>
        prev.map((section) => {
          const removeIds = targetIdsBySection.get(section.id);
          if (!removeIds) return section;
          return {
            ...section,
            questions: section.questions.filter((question) => !removeIds.has(question.id)),
          };
        })
      );

      setSelectedQuestionKey((prev) => (prev && targetKeys.has(prev) ? null : prev));
      setSettingsTarget((prev) =>
        prev && targetKeys.has(`${prev.sectionId}:${prev.questionId}`) ? null : prev
      );
      setLogicTarget((prev) =>
        prev && targetKeys.has(`${prev.sectionId}:${prev.questionId}`) ? null : prev
      );
      setLogicByQuestionKey((prev) => {
        const next = { ...prev };
        for (const key of targetKeys) {
          delete next[key];
        }
        return next;
      });
      setBulkEditTarget((prev) =>
        prev && targetKeys.has(`${prev.sectionId}:${prev.questionId}`) ? null : prev
      );
      setBulkEditMatrixTarget((prev) =>
        prev && targetKeys.has(`${prev.sectionId}:${prev.questionId}`) ? null : prev
      );
      setDeleteQuestionTarget((prev) =>
        prev && targetKeys.has(`${prev.sectionId}:${prev.questionId}`) ? null : prev
      );
    },
    []
  );

  const clearShowHideLogicByTarget = useCallback((targets: SurveyQuestionTarget[]) => {
    if (targets.length === 0) return;

    const targetKeys = new Set(
      targets.map((target) => `${target.sectionId}:${target.questionId}`)
    );

    setLogicByQuestionKey((prev) => {
      const next = { ...prev };
      for (const key of targetKeys) {
        delete next[key];
      }
      return next;
    });
  }, []);

  const updateQuestionCodesByTarget = useCallback((updates: QuestionCodeUpdate[]) => {
    if (updates.length === 0) return;

    const updateMap = new Map(
      updates.map((update) => [`${update.sectionId}:${update.questionId}`, update.code])
    );

    setSections((prev) =>
      prev.map((section) => ({
        ...section,
        questions: section.questions.map((question) => {
          const key = `${section.id}:${question.id}`;
          const nextCode = updateMap.get(key);
          return nextCode !== undefined ? { ...question, code: nextCode } : question;
        }),
      }))
    );
  }, []);

  useEffect(() => {
    registerRemoveQuestions(removeQuestionsByTarget);
    return () => registerRemoveQuestions(null);
  }, [registerRemoveQuestions, removeQuestionsByTarget]);

  useEffect(() => {
    registerClearShowHideLogic(clearShowHideLogicByTarget);
    return () => registerClearShowHideLogic(null);
  }, [registerClearShowHideLogic, clearShowHideLogicByTarget]);

  useEffect(() => {
    registerUpdateQuestionCodes(updateQuestionCodesByTarget);
    return () => registerUpdateQuestionCodes(null);
  }, [registerUpdateQuestionCodes, updateQuestionCodesByTarget]);

  useEffect(() => {
    const pending = pendingScrollQuestionRef.current;
    if (!pending) return;
    pendingScrollQuestionRef.current = null;
    const el = document.getElementById(
      `survey-question-${pending.sectionId}-${pending.questionId}`
    );
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    });
  }, [sections]);

  const handlePageControl = useCallback(
    (action: string) => {
      toast(action);
    },
    [toast]
  );

  const handleTogglePageBreak = useCallback(
    (sectionId: string, insertIndex: number) => {
      const section = sections.find((sec) => sec.id === sectionId);
      if (!section) return;

      const slotKey = getPageBreakSlotKey(sectionId, insertIndex, section.questions);
      const nextHasPageBreak = !hasPageBreakAtSlot(pageBreakBySlotKey, slotKey);
      setPageBreakBySlotKey((prev) => ({ ...prev, [slotKey]: nextHasPageBreak }));
      toast(nextHasPageBreak ? 'Page break added' : 'Page break removed');
    },
    [pageBreakBySlotKey, sections, toast]
  );

  const handleAddOption = useCallback(
    (
      sectionId: string,
      questionId: string,
      kind: 'option' | 'other' | 'na' = 'option'
    ) => {
      let message = 'Option added';
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              if (kind === 'other' && questionHasOtherOption(q)) {
                message = 'Other is already added';
                return q;
              }
              if (kind === 'na' && questionHasNotApplicableOption(q)) {
                message = 'N/A is already added';
                return q;
              }
              const label =
                kind === 'other'
                  ? 'Other'
                  : kind === 'na'
                    ? 'N/A'
                    : `Option ${q.options.length + 1}`;
              message =
                kind === 'other'
                  ? 'Other option added'
                  : kind === 'na'
                    ? 'N/A option added'
                    : 'Option added';
              return {
                ...q,
                options: [
                  ...q.options,
                  { id: `opt-${Date.now()}`, label },
                ],
              };
            }),
          };
        })
      );
      toast(message);
    },
    [toast]
  );

  const handleAnswerOptionMenuAction = useCallback(
    (
      sectionId: string,
      questionId: string,
      optionId: string,
      action: AnswerOptionMenuAction,
      payload?: { groupLabel?: string }
    ) => {
      if (action === 'rich-content-editor') {
        toast('Rich Content Editor');
        return;
      }

      if (action === 'open-group-editor') {
        setAssignGroupTarget({
          sectionId,
          questionId,
          focusOptionId: optionId,
          groupLabel: payload?.groupLabel?.trim() || undefined,
        });
        return;
      }

      if (action === 'remove-group') {
        setSections((prev) =>
          prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            return {
              ...sec,
              questions: sec.questions.map((q) => {
                if (q.id !== questionId) return q;
                return {
                  ...q,
                  options: q.options.map((option) =>
                    option.id === optionId
                      ? { ...option, groupLabel: undefined }
                      : option
                  ),
                };
              }),
            };
          })
        );
        toast('Removed from group');
        return;
      }

      if (
        action === 'dynamic-comment-box-enable' ||
        action === 'dynamic-comment-box-remove'
      ) {
        const questionKey = `${sectionId}:${questionId}`;
        const question = sections
          .find((sec) => sec.id === sectionId)
          ?.questions.find((q) => q.id === questionId);
        if (!question) return;

        const optionIds = getDynamicTextTargetIds(question);
        const enable = action === 'dynamic-comment-box-enable';
        setLogicByQuestionKey((prev) => {
          const current =
            prev[questionKey] ?? createDefaultQuestionLogicState(optionIds);
          const existing =
            current.dynamicTextComments.byOptionId[optionId] ?? {
              status: 'disabled' as const,
              labelName: '',
            };
          return {
            ...prev,
            [questionKey]: {
              ...current,
              dynamicTextComments: {
                ...current.dynamicTextComments,
                byOptionId: {
                  ...current.dynamicTextComments.byOptionId,
                  [optionId]: enable
                    ? {
                        status: 'enabled',
                        labelName: existing.labelName.trim() || 'Comment',
                      }
                    : { status: 'disabled', labelName: '' },
                },
              },
            },
          };
        });
        toast(enable ? 'Dynamic Comment Box added' : 'Dynamic Comment Box removed');
        return;
      }

      let message: string | null = null;
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              if (action === 'remove-option') {
                if (q.options.length <= 1) {
                  message = 'A question must have at least one option';
                  return q;
                }
                message = 'Option removed';
                return {
                  ...q,
                  options: q.options.filter((option) => option.id !== optionId),
                };
              }
              if (action === 'exclusive') {
                const target = q.options.find((option) => option.id === optionId);
                const nextExclusive = !target?.exclusive;
                message = nextExclusive
                  ? 'Exclusive applied'
                  : 'Exclusive cleared';
                return {
                  ...q,
                  options: q.options.map((option) =>
                    option.id === optionId
                      ? { ...option, exclusive: nextExclusive }
                      : option
                  ),
                };
              }
              if (action === 'default-selected') {
                const target = q.options.find((option) => option.id === optionId);
                const nextSelected = !target?.defaultSelected;
                message = nextSelected
                  ? 'Default selected applied'
                  : 'Default selected cleared';
                return {
                  ...q,
                  options: q.options.map((option) => ({
                    ...option,
                    defaultSelected: option.id === optionId ? nextSelected : false,
                  })),
                };
              }
              return q;
            }),
          };
        })
      );
      if (message) toast(message);
    },
    [sections, toast]
  );

  const handleBulkEdit = useCallback((sectionId: string, questionId: string) => {
    setBulkEditTarget({ sectionId, questionId });
  }, []);

  const handleQuestionTextChange = useCallback(
    (sectionId: string, questionId: string, text: string) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id === questionId ? { ...q, text } : q
            ),
          };
        })
      );
    },
    []
  );

  const handleConjointChange = useCallback(
    (sectionId: string, questionId: string, conjoint: SurveyQuestionConjoint) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id === questionId ? { ...q, conjoint } : q
            ),
          };
        })
      );
    },
    []
  );

  const handleOptionLabelChange = useCallback(
    (sectionId: string, questionId: string, optionId: string, label: string) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              return {
                ...q,
                options: q.options.map((option) =>
                  option.id === optionId ? { ...option, label } : option
                ),
              };
            }),
          };
        })
      );
    },
    []
  );

  const handleReorderOptions = useCallback(
    (sectionId: string, questionId: string, options: SurveyQuestionOption[]) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id === questionId ? { ...q, options } : q
            ),
          };
        })
      );
    },
    []
  );

  const handleSmileyOptionLabelChange = useCallback(
    (sectionId: string, questionId: string, optionId: string, label: string) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId || !q.smileyRating) return q;
              return {
                ...q,
                smileyRating: {
                  ...q.smileyRating,
                  options: q.smileyRating.options.map((option) =>
                    option.id === optionId ? { ...option, label } : option
                  ),
                },
              };
            }),
          };
        })
      );
    },
    []
  );

  const handleThumbsChoiceLabelChange = useCallback(
    (sectionId: string, questionId: string, choiceId: string, label: string) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId || !q.thumbsUpDown) return q;
              return {
                ...q,
                thumbsUpDown: {
                  ...q.thumbsUpDown,
                  choices: q.thumbsUpDown.choices.map((choice) =>
                    choice.id === choiceId ? { ...choice, label } : choice
                  ),
                },
              };
            }),
          };
        })
      );
    },
    []
  );

  const applyLookupTableBulkConversion = useCallback(
    (
      sectionId: string,
      questionId: string,
      payload: {
        optionLabels: string[];
        otherOption: boolean;
        notApplicableOption: boolean;
      }
    ) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              return applyBulkEditToQuestion(q, payload, true);
            }),
          };
        })
      );
      setBulkEditTarget(null);
    },
    []
  );

  const handleBulkEditSave = useCallback(
    (payload: {
      optionLabels: string[];
      otherOption: boolean;
      notApplicableOption: boolean;
    }): 'saved' | 'converted' | 'blocked' => {
      if (!bulkEditTarget) return 'saved';
      const { sectionId, questionId } = bulkEditTarget;
      const question = sections
        .find((sec) => sec.id === sectionId)
        ?.questions.find((q) => q.id === questionId);

      if (!question) return 'saved';

      const optionCount = countBulkEditOptions(
        payload.optionLabels,
        payload.otherOption,
        payload.notApplicableOption
      );
      const requiresLookupTable =
        isSelectOneQuestion(question) && optionCount > SELECT_ONE_MAX_BULK_OPTIONS;

      if (requiresLookupTable) {
        const questionKey = `${sectionId}:${questionId}`;
        const optionIds = question.options.map((option) => option.id);
        const savedLogic =
          logicByQuestionKey[questionKey] ?? createDefaultQuestionLogicState(optionIds);
        const conflicts = collectLookupTableConversionLogicConflicts(savedLogic, optionIds);

        if (conflicts.length > 0) {
          setPendingLookupTableBulkConversion({ sectionId, questionId, payload });
          setLookupTableBulkConversionConflicts(conflicts);
          setLookupTableBulkConversionOpen(true);
          setBulkEditTarget(null);
          return 'blocked';
        }

        applyLookupTableBulkConversion(sectionId, questionId, payload);
        return 'converted';
      }

      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              return applyBulkEditToQuestion(q, payload, false);
            }),
          };
        })
      );
      setBulkEditTarget(null);
      return 'saved';
    },
    [applyLookupTableBulkConversion, bulkEditTarget, logicByQuestionKey, sections]
  );

  const handleRemoveLookupTableConflict = useCallback(
    (conflict: LookupTableConversionLogicConflict) => {
      if (!pendingLookupTableBulkConversion) return;
      const { sectionId, questionId, payload } = pendingLookupTableBulkConversion;
      const questionKey = `${sectionId}:${questionId}`;
      const question = sections
        .find((sec) => sec.id === sectionId)
        ?.questions.find((q) => q.id === questionId);
      if (!question) return;

      const optionIds = question.options.map((option) => option.id);
      const currentLogic =
        logicByQuestionKey[questionKey] ?? createDefaultQuestionLogicState(optionIds);
      const nextLogic = clearLookupTableUnsupportedLogic(
        currentLogic,
        optionIds,
        conflict.logicType
      );
      const nextConflicts = collectLookupTableConversionLogicConflicts(nextLogic, optionIds);

      setLogicByQuestionKey((prev) => ({
        ...prev,
        [questionKey]: nextLogic,
      }));

      if (conflict.logicType === 'extraction') {
        setSections((prev) =>
          prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            return {
              ...sec,
              questions: removeExtractedQuestionFromSection(sec.questions, questionId),
            };
          })
        );
      }

      setLookupTableBulkConversionConflicts(nextConflicts);
      showToast({
        message: `${conflict.typeLabel} logic removed`,
        variant: 'success',
      });
    },
    [logicByQuestionKey, pendingLookupTableBulkConversion, sections, showToast]
  );

  const handleSaveAsLookupTable = useCallback(() => {
    if (!pendingLookupTableBulkConversion) return;
    const { sectionId, questionId, payload } = pendingLookupTableBulkConversion;
    const questionKey = `${sectionId}:${questionId}`;
    const question = sections
      .find((sec) => sec.id === sectionId)
      ?.questions.find((q) => q.id === questionId);
    if (!question) return;

    const optionIds = question.options.map((option) => option.id);
    const savedLogic =
      logicByQuestionKey[questionKey] ?? createDefaultQuestionLogicState(optionIds);
    const remainingConflicts = collectLookupTableConversionLogicConflicts(
      savedLogic,
      optionIds
    );
    if (remainingConflicts.length > 0) return;

    applyLookupTableBulkConversion(sectionId, questionId, payload);
    setPendingLookupTableBulkConversion(null);
    setLookupTableBulkConversionOpen(false);
    setLookupTableBulkConversionConflicts([]);
    showToast({
      message: 'Question converted to Lookup Table with answer options updated',
      variant: 'success',
    });
  }, [
    applyLookupTableBulkConversion,
    logicByQuestionKey,
    pendingLookupTableBulkConversion,
    sections,
    showToast,
  ]);

  const bulkEditQuestion = bulkEditTarget
    ? sections
        .find((sec) => sec.id === bulkEditTarget.sectionId)
        ?.questions.find((q) => q.id === bulkEditTarget.questionId)
    : undefined;

  const assignGroupQuestion = assignGroupTarget
    ? sections
        .find((sec) => sec.id === assignGroupTarget.sectionId)
        ?.questions.find((q) => q.id === assignGroupTarget.questionId)
    : undefined;

  const handleAssignOptionGroupSave = useCallback(
    (payload: { groupLabel: string; optionIds: string[] }) => {
      if (!assignGroupTarget) return;
      const { sectionId, questionId, groupLabel: previousGroupLabel } = assignGroupTarget;
      const selected = new Set(payload.optionIds);
      const nextGroup = payload.groupLabel.trim();
      const previousGroup = previousGroupLabel?.trim();

      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId) return q;
              return {
                ...q,
                options: q.options.map((option) => {
                  if (selected.has(option.id)) {
                    return { ...option, groupLabel: nextGroup };
                  }
                  if (
                    previousGroup &&
                    option.groupLabel?.trim() === previousGroup
                  ) {
                    return { ...option, groupLabel: undefined };
                  }
                  return option;
                }),
              };
            }),
          };
        })
      );
      setAssignGroupTarget(null);
      toast(
        previousGroup
          ? `Updated group “${nextGroup}”`
          : `Created group “${nextGroup}”`
      );
    },
    [assignGroupTarget, toast]
  );

  const bulkEditMatrixQuestion = bulkEditMatrixTarget
    ? sections
        .find((sec) => sec.id === bulkEditMatrixTarget.sectionId)
        ?.questions.find((q) => q.id === bulkEditMatrixTarget.questionId)
    : undefined;

  const logicQuestion = logicTarget
    ? sections
        .find((sec) => sec.id === logicTarget.sectionId)
        ?.questions.find((q) => q.id === logicTarget.questionId)
    : undefined;

  const logicQuestionKey = logicTarget
    ? `${logicTarget.sectionId}:${logicTarget.questionId}`
    : null;

  const allQuestions = useMemo(
    () => sections.flatMap((section) => section.questions),
    [sections]
  );

  // Logic that references a looped question also needs to say which loop it means.
  // Key by criteria question id (not code) so duplicate codes across blocks don't leak.
  const logicLoopContexts = useMemo(() => {
    const contexts: Record<number, QuestionLoopContext> = {};
    const currentSectionId = logicTarget?.sectionId ?? null;
    sections.forEach((section) => {
      const looping = loopingBySectionId[section.id];
      if (!looping?.enabled) return;
      const sameBlock = section.id === currentSectionId;
      const context: QuestionLoopContext = {
        blockTitle: section.title,
        sameBlock,
        options: buildLoopReferenceOptions(looping, sameBlock),
        defaultRef: getDefaultLoopRef(sameBlock),
      };
      toCriteriaQuestionsFromEditor(detail.survey.id, section.questions).forEach((question) => {
        contexts[question.id] = context;
      });
    });
    return contexts;
  }, [detail.survey.id, loopingBySectionId, logicTarget?.sectionId, sections]);

  const settingsQuestionKey = settingsTarget
    ? `${settingsTarget.sectionId}:${settingsTarget.questionId}`
    : null;

  const settingsQuestion = settingsTarget
    ? sections
        .find((sec) => sec.id === settingsTarget.sectionId)
        ?.questions.find((q) => q.id === settingsTarget.questionId)
    : undefined;

  const settingsDeepDiveConfig =
    settingsQuestion && isDeepDiveConfigQuestion(settingsQuestion)
      ? readDeepDiveFollowUpQuestionConfig(settingsQuestion)
      : null;
  const settingsListenAiConfig =
    settingsQuestion && isListenAiConfigQuestion(settingsQuestion)
      ? readListenAiConfig(settingsQuestion)
      : null;

  const validationQuestion = validationTarget
    ? sections
        .find((sec) => sec.id === validationTarget.sectionId)
        ?.questions.find((q) => q.id === validationTarget.questionId)
    : undefined;

  const validationQuestionKey = validationTarget
    ? `${validationTarget.sectionId}:${validationTarget.questionId}`
    : null;

  const handleOpenLogic = useCallback((sectionId: string, questionId: string) => {
    setLogicTarget({ sectionId, questionId });
  }, []);

  const getQuestionLogic = useCallback(
    (questionKey: string, question: SurveyQuestion): QuestionLogicState =>
      logicByQuestionKey[questionKey] ??
      createDefaultQuestionLogicState(question.options.map((option) => option.id)),
    [logicByQuestionKey]
  );

  const handleLogicSave = useCallback(
    (sectionId: string, questionId: string, state: QuestionLogicState) => {
      const questionKey = `${sectionId}:${questionId}`;
      setLogicByQuestionKey((prev) => ({
        ...prev,
        [questionKey]: state,
      }));

      let extractedQuestionId: string | null = null;
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const sourceIndex = sec.questions.findIndex((question) => question.id === questionId);
          if (sourceIndex < 0) return sec;

          if (state.logicType !== 'extraction') {
            return {
              ...sec,
              questions: removeExtractedQuestionFromSection(sec.questions, questionId),
            };
          }

          const sourceQuestion = sec.questions[sourceIndex];
          const result = upsertExtractedQuestionInSection(
            sec.questions,
            sourceIndex,
            sourceQuestion,
            state.extraction
          );
          extractedQuestionId = result.extractedQuestionId;
          return { ...sec, questions: result.questions };
        })
      );

      if (extractedQuestionId) {
        pendingScrollQuestionRef.current = {
          sectionId,
          questionId: extractedQuestionId,
        };
        setSelectedQuestionKey(`${sectionId}:${extractedQuestionId}`);
      }
    },
    []
  );

  const handleModifyExtraction = useCallback((sectionId: string, sourceQuestionId: string) => {
    setLogicTarget({ sectionId, questionId: sourceQuestionId });
    pendingScrollQuestionRef.current = { sectionId, questionId: sourceQuestionId };
    setSelectedQuestionKey(`${sectionId}:${sourceQuestionId}`);
  }, []);

  const handleExtractionSourceClick = useCallback(
    (sectionId: string, sourceQuestionId: string) => {
      pendingScrollQuestionRef.current = { sectionId, questionId: sourceQuestionId };
      setSelectedQuestionKey(`${sectionId}:${sourceQuestionId}`);
    },
    []
  );

  const handleOpenSettings = useCallback((sectionId: string, questionId: string) => {
    const questionKey = `${sectionId}:${questionId}`;
    setSelectedQuestionKey(questionKey);
    setSurveyAgentOpen(false);
    setSettingsTarget({ sectionId, questionId });
  }, []);

  const handleOpenValidation = useCallback((sectionId: string, questionId: string) => {
    setValidationTarget({ sectionId, questionId });
  }, []);

  const getQuestionValidation = useCallback(
    (question: SurveyQuestion, questionKey: string): QuestionValidationState =>
      validationByQuestionKey[questionKey] ?? createDefaultQuestionValidation(question.required),
    [validationByQuestionKey]
  );

  const handleValidationApply = useCallback(
    (sectionId: string, questionId: string, state: QuestionValidationState) => {
      const questionKey = `${sectionId}:${questionId}`;
      setValidationByQuestionKey((prev) => ({
        ...prev,
        [questionKey]: state,
      }));
    },
    []
  );

  const handleSettingsChange = useCallback(
    (questionKey: string, settings: QuestionSettings, question: SurveyQuestion) => {
      setQuestionSettingsByKey((prev) => ({ ...prev, [questionKey]: settings }));
      const [sectionId, questionId] = questionKey.split(':');
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((item) =>
              item.id === questionId
                ? {
                    ...item,
                    buttonType: settings.buttonType,
                    autoSubmitOnSelection: settings.autoSubmitOnSelection,
                  }
                : item
            ),
          };
        })
      );

      const isStandardChoiceQuestion =
        (!question.kind || question.kind === 'standard') && question.options.length > 0;
      if (!isStandardChoiceQuestion) return;

      const nextInputKind =
        settings.answerType === 'checkbox'
          ? 'checkbox'
          : settings.answerType === 'radio'
            ? 'radio'
            : null;
      if (!nextInputKind || question.inputKind === nextInputKind) return;

      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((item) => {
              if (item.id !== questionId) return item;
              return {
                ...item,
                inputKind: nextInputKind,
                addQuestionTypeId:
                  nextInputKind === 'checkbox'
                    ? 'select-many'
                    : item.addQuestionTypeId === 'select-many'
                      ? undefined
                      : item.addQuestionTypeId,
              };
            }),
          };
        })
      );
    },
    []
  );

  const getQuestionSettings = useCallback(
    (question: SurveyQuestion, questionKey: string): QuestionSettings => {
      const settings =
        questionSettingsByKey[questionKey] ??
        getDefaultSettingsForQuestion(question.inputKind, question.addQuestionTypeId);
      return {
        ...settings,
        buttonType: settings.buttonType ?? question.buttonType ?? 'default',
        autoSubmitOnSelection:
          settings.autoSubmitOnSelection ?? question.autoSubmitOnSelection ?? false,
        answerDisplayOrder: normalizeAnswerDisplayOrder(settings.answerDisplayOrder),
        randomizeAnswerCount: normalizeRandomizeAnswerCount(
          settings.randomizeAnswerCount,
          question.options.length
        ),
      };
    },
    [questionSettingsByKey]
  );

  const buildPreviewFollowUp = useCallback(
    (itemSectionId: string, followUpQuestion: SurveyQuestion) => {
      const questionKey = `${itemSectionId}:${followUpQuestion.id}`;
      const questionSettings = getQuestionSettings(followUpQuestion, questionKey);
      const questionLogic = getQuestionLogic(questionKey, followUpQuestion);
      const optionIds = (followUpQuestion.options ?? []).map((option) => option.id);

      return {
        ...toQuestionPreviewFollowUp(followUpQuestion, questionSettings),
        answerDisplayOrder: questionSettings.answerDisplayOrder,
        randomizeAnswerCount: questionSettings.randomizeAnswerCount,
        alternateFlipReversed:
          questionSettings.answerDisplayOrder === 'alternate-flip'
            ? getAndAdvanceAlternateFlipState(detail.survey.id, followUpQuestion.code)
            : undefined,
        showHideOptions: toShowHideOptionsPreviewConfig(questionLogic, optionIds),
      };
    },
    [detail.survey.id, getQuestionLogic, getQuestionSettings]
  );

  const getMultiPointSettings = useCallback(
    (questionKey: string): MultiPointScalesSettings => {
      return {
        ...DEFAULT_MULTI_POINT_SETTINGS,
        ...multiPointSettingsByKey[questionKey],
      };
    },
    [multiPointSettingsByKey]
  );

  const handleMultiPointSettingsChange = useCallback(
    (questionKey: string, settings: MultiPointScalesSettings) => {
      setMultiPointSettingsByKey((prev) => ({ ...prev, [questionKey]: settings }));
    },
    []
  );

  const openQuestionPreviewTab = useCallback((signature: string, url: string) => {
    const now = Date.now();
    const lastLaunch = previewLaunchGuardRef.current;
    if (lastLaunch && lastLaunch.signature === signature && now - lastLaunch.at < 750) {
      return;
    }
    previewLaunchGuardRef.current = { signature, at: now };
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const getCaptchaSettings = useCallback(
    (questionKey: string): CaptchaSettings => {
      const surveyDefaults: CaptchaSettings =
        detail.survey.id === RECAPTCHA_V3_SURVEY_ID
          ? { ...DEFAULT_CAPTCHA_SETTINGS, recaptchaType: 'invisible' }
          : DEFAULT_CAPTCHA_SETTINGS;
      return {
        ...surveyDefaults,
        ...captchaSettingsByKey[questionKey],
      };
    },
    [captchaSettingsByKey, detail.survey.id]
  );

  const handleCaptchaSettingsChange = useCallback(
    (questionKey: string, settings: CaptchaSettings) => {
      setCaptchaSettingsByKey((prev) => ({ ...prev, [questionKey]: settings }));
    },
    []
  );

  const getDeepDiveFollowUpSettings = useCallback(
    (sectionId: string, questionId: string): DeepDiveFollowUpSettings => {
      const configEntry = findDeepDiveFollowUpConfigQuestion(sections);
      if (configEntry) {
        const config = readDeepDiveFollowUpQuestionConfig(configEntry.question);
        if (
          config &&
          config.targetSectionId === sectionId &&
          config.targetQuestionId === questionId
        ) {
          return resolveDeepDiveFollowUpSettings(config);
        }
      }

      return { ...DEFAULT_DEEPDIVE_FOLLOW_UP_SETTINGS };
    },
    [sections]
  );

  const handleListenAiConfigChange = useCallback(
    (questionId: string, nextConfig: ListenAiQuestionConfig) => {
      if (nextConfig.studyId && nextConfig.study.title.trim()) {
        upsertListenAiStudyInCatalog(nextConfig.study);
      }
      setSections((prev) => updateListenAiConfig(prev, questionId, nextConfig));
    },
    []
  );

  const handleDeepDiveConfigChange = useCallback(
    (nextConfig: DeepDiveFollowUpQuestionConfig) => {
      let nextSections: SurveySection[] | null = null;
      setSections((prev) => {
        let next = updateDeepDiveFollowUpConfigQuestion(prev, nextConfig);
        if (isDeepDiveTargetSelected(nextConfig)) {
          next = placeDeepDiveImmediatelyAfterTarget(
            next,
            nextConfig.targetSectionId,
            nextConfig.targetQuestionId
          );
        }
        const target = findSurveyQuestionById(
          next,
          nextConfig.targetSectionId,
          nextConfig.targetQuestionId
        );
        if (target) {
          syncDeepDiveSettingsToPreviewSessions(detail.survey.id, target.code, nextConfig);
        }
        nextSections = next;
        return next;
      });

      // DeepDive may move to the target's section — keep an open settings panel pointed at it.
      if (nextSections) {
        const configEntry = findDeepDiveFollowUpConfigQuestion(nextSections);
        if (configEntry) {
          setSettingsTarget((prevTarget) => {
            if (!prevTarget || prevTarget.questionId !== configEntry.question.id) {
              return prevTarget;
            }
            if (prevTarget.sectionId === configEntry.sectionId) return prevTarget;
            return {
              sectionId: configEntry.sectionId,
              questionId: configEntry.question.id,
            };
          });
        }
      }
    },
    [detail.survey.id]
  );

  const updateQuestionMatrix = useCallback(
    (
      sectionId: string,
      questionId: string,
      updater: (matrix: SurveyMatrix) => SurveyMatrix
    ) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) => {
              if (q.id !== questionId || !q.matrix) return q;
              return { ...q, matrix: updater(q.matrix) };
            }),
          };
        })
      );
    },
    []
  );

  const handleMatrixAnchorChange = useCallback(
    (
      sectionId: string,
      questionId: string,
      anchor: 'leftAnchor' | 'rightAnchor',
      value: string
    ) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        [anchor]: value,
      }));
    },
    [updateQuestionMatrix]
  );

  const handleMatrixColumnLabelChange = useCallback(
    (sectionId: string, questionId: string, columnId: string, label: string) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        columns: matrix.columns.map((column) =>
          column.id === columnId ? { ...column, label } : column
        ),
      }));
    },
    [updateQuestionMatrix]
  );

  const handleMatrixRowLabelChange = useCallback(
    (sectionId: string, questionId: string, rowId: string, label: string) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        rows: matrix.rows.map((row) => (row.id === rowId ? { ...row, label } : row)),
      }));
    },
    [updateQuestionMatrix]
  );

  const handleAddMatrixRow = useCallback(
    (sectionId: string, questionId: string) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => {
        const nextIndex = matrix.rows.length + 1;
        return {
          ...matrix,
          rows: [
            ...matrix.rows,
            { id: `row-${Date.now()}`, label: `Row ${nextIndex}` },
          ],
        };
      });
      toast('Row added');
    },
    [toast, updateQuestionMatrix]
  );

  const handleAddFlexMatrixColumn = useCallback(
    (sectionId: string, questionId: string, cellType: FlexMatrixCellType) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        columns: [...matrix.columns, createFlexMatrixColumn(cellType, matrix.columns)],
      }));
      toast('Column added');
    },
    [toast, updateQuestionMatrix]
  );

  const handleRemoveFlexMatrixColumn = useCallback(
    (sectionId: string, questionId: string, columnId: string) => {
      const question = sections
        .find((section) => section.id === sectionId)
        ?.questions.find((item) => item.id === questionId);
      const columnCount = question?.matrix?.columns.length ?? 0;
      if (columnCount <= 1) {
        toast('At least one column is required');
        return;
      }
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        columns: matrix.columns.filter((column) => column.id !== columnId),
      }));
      toast('Column removed');
    },
    [sections, toast, updateQuestionMatrix]
  );

  const handleFlexMatrixColumnOptionsChange = useCallback(
    (sectionId: string, questionId: string, columnId: string, options: string[]) => {
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        columns: matrix.columns.map((column) =>
          column.id === columnId ? { ...column, options } : column
        ),
      }));
    },
    [updateQuestionMatrix]
  );

  const handleToggleFlexMatrixColumnExcludeFromValidation = useCallback(
    (sectionId: string, questionId: string, columnId: string) => {
      const column = sections
        .find((section) => section.id === sectionId)
        ?.questions.find((item) => item.id === questionId)
        ?.matrix?.columns.find((item) => item.id === columnId);
      const nextExcluded = !column?.excludeFromValidation;
      updateQuestionMatrix(sectionId, questionId, (matrix) => ({
        ...matrix,
        columns: matrix.columns.map((item) =>
          item.id === columnId ? { ...item, excludeFromValidation: nextExcluded } : item
        ),
      }));
      toast(
        nextExcluded ? 'Column excluded from validation' : 'Column included in validation'
      );
    },
    [sections, toast, updateQuestionMatrix]
  );

  const handleBulkEditMatrixSave = useCallback(
    (lines: string[]) => {
      if (!bulkEditMatrixTarget) return;
      const { sectionId, questionId, target } = bulkEditMatrixTarget;
      updateQuestionMatrix(sectionId, questionId, (matrix) => {
        if (target === 'rows') {
          return {
            ...matrix,
            rows: lines.map((label, index) => {
              const existing = matrix.rows[index];
              return existing
                ? { ...existing, label }
                : { id: `row-${Date.now()}-${index}`, label };
            }),
          };
        }
        return {
          ...matrix,
          columns: lines.map((label, index) => {
            const existing = matrix.columns[index];
            return existing
              ? { ...existing, label }
              : { id: `col-${Date.now()}-${index}`, label };
          }),
        };
      });
      setBulkEditMatrixTarget(null);
    },
    [bulkEditMatrixTarget, updateQuestionMatrix]
  );

  const handleQuestionCodeChange = useCallback(
    (sectionId: string, questionId: string, code: string) => {
      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          return {
            ...sec,
            questions: sec.questions.map((q) =>
              q.id === questionId ? { ...q, code } : q
            ),
          };
        })
      );
    },
    []
  );

  const handleAddBlock = useCallback(() => {
    const nextNumber = sections.length + 1;
    const newSection: SurveySection = {
      id: `section-block-${Date.now()}`,
      title: `Block ${nextNumber}`,
      questions: [],
    };
    setSections((prev) => [...prev, newSection]);
    showToast({ message: `${newSection.title} added`, variant: 'success' });
  }, [sections.length, setSections, showToast]);

  const handleSectionBlockMenuAction = useCallback(
    (sectionId: string, action: SectionBlockMenuAction) => {
      const section = sections.find((item) => item.id === sectionId);
      if (!section) return;

      switch (action) {
        case 'preview': {
          openSurveyFullPreview(
            detail.survey.id,
            buildSurveyFullPreviewSession({
              surveyId: detail.survey.id,
              surveyTitle: detail.editorTitle,
              sections,
              sectionId: section.id,
            })
          );
          return;
        }
        case 'copy':
          showToast({ message: `${section.title} copied`, variant: 'success' });
          return;
        case 'reorder':
          showToast({ message: `Reorder ${section.title}`, variant: 'info' });
          return;
        case 'randomize-questions':
          showToast({ message: `Randomize questions in ${section.title}`, variant: 'success' });
          return;
        case 'looping':
          setLoopingSectionId(section.id);
          return;
        case 'block-flow':
          setBlockFlowOpen(true);
          return;
        case 'delete': {
          if (sections.length <= 1) {
            showToast({
              message: 'A survey must have at least one block',
              variant: 'error',
            });
            return;
          }
          setSections((prev) => prev.filter((item) => item.id !== sectionId));
          setLoopingBySectionId((prev) => {
            const { [sectionId]: _removed, ...rest } = prev;
            return rest;
          });
          showToast({ message: `${section.title} deleted`, variant: 'success' });
          return;
        }
      }
    },
    [detail.editorTitle, detail.survey.id, sections, setBlockFlowOpen, setLoopingSectionId, setSections, showToast]
  );

  const handleQuestionMenuAction = useCallback(
    (sectionId: string, questionId: string, action: QuestionMenuAction) => {
      const section = sections.find((sec) => sec.id === sectionId);
      const question = section?.questions.find((q) => q.id === questionId);
      if (!question) return;

      switch (action) {
        case 'preview': {
          openSurveyFullPreview(
            detail.survey.id,
            buildSurveyFullPreviewSession({
              surveyId: detail.survey.id,
              surveyTitle: detail.editorTitle,
              sections,
              startQuestionId: questionId,
            })
          );
          return;
        }
        case 'copy': {
          if (isDeepDiveFollowUpConfigQuestion(question)) {
            toast('Only one DeepDive block is allowed per survey');
            return;
          }
          const copy = cloneQuestionForCopy(question);
          const sourceKey = `${sectionId}:${questionId}`;
          setSections((prev) =>
            prev.map((sec) => {
              if (sec.id !== sectionId) return sec;
              const index = sec.questions.findIndex((q) => q.id === questionId);
              const maxNum = sec.questions.reduce((m, q) => Math.max(m, q.number), 0);
              const inserted = {
                ...copy,
                number: maxNum + 1,
                code: `Q${maxNum + 1}`,
              };
              const nextQuestions = [...sec.questions];
              nextQuestions.splice(index + 1, 0, inserted);
              return { ...sec, questions: nextQuestions };
            })
          );
          if (isMultiPointScalesQuestion(question)) {
            const sourceSettings = getMultiPointSettings(sourceKey);
            setMultiPointSettingsByKey((prev) => ({
              ...prev,
              [`${sectionId}:${copy.id}`]: sourceSettings,
            }));
          }
          toast('Question copied');
          return;
        }
        case 'save-to-library':
          toast('Question saved to library');
          return;
        case 'reorder':
          setReorderTarget({ sectionId, questionId });
          return;
        case 'delete':
          setDeleteQuestionTarget({ sectionId, questionId });
          return;
        default:
          return;
      }
    },
    [detail.editorTitle, detail.survey.id, getMultiPointSettings, sections, toast]
  );

  const handleConfirmDeleteQuestion = useCallback(() => {
    if (!deleteQuestionTarget) return;
    const { sectionId, questionId } = deleteQuestionTarget;
    const questionKey = `${sectionId}:${questionId}`;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        return {
          ...sec,
          questions: sec.questions.filter((q) => q.id !== questionId),
        };
      })
    );
    if (selectedQuestionKey === questionKey) {
      setSelectedQuestionKey(null);
    }
    if (settingsTarget?.sectionId === sectionId && settingsTarget.questionId === questionId) {
      setSettingsTarget(null);
    }
    setLogicTarget((prev) =>
      prev?.sectionId === sectionId && prev.questionId === questionId ? null : prev
    );
    setLogicByQuestionKey((prev) => {
      const next = { ...prev };
      delete next[questionKey];
      return next;
    });
    setDeleteQuestionTarget(null);
    toast('Question deleted');
  }, [deleteQuestionTarget, selectedQuestionKey, settingsTarget, toast]);

  const handleAddQuestionSelect = useCallback(
    (
      sectionId: string,
      insertIndex: number,
      category: string,
      typeLabel: string,
      typeId: string
    ) => {
      if (isPublishSendPaused()) {
        showToast({ message: PHISHING_ACCOUNT_REVIEW_COPY, variant: 'error' });
        return;
      }
      if (typeId === 'select-one') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: `Question ${nextNum}`,
              required: true,
              inputKind: 'radio',
              addQuestionTypeId: 'select-one',
              options: [
                { id: `opt-${ts}-1`, label: 'Option 1' },
                { id: `opt-${ts}-2`, label: 'Option 2' },
              ],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Select One question added', variant: 'success' });
        return;
      }

      if (typeId === 'select-many') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: `Question ${nextNum}`,
              required: true,
              inputKind: 'checkbox',
              addQuestionTypeId: 'select-many',
              options: [
                { id: `opt-${ts}-1`, label: 'Option 1' },
                { id: `opt-${ts}-2`, label: 'Option 2' },
              ],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Select Many question added', variant: 'success' });
        return;
      }

      if (typeId === 'dropdown') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_DROPDOWN_QUESTION_TEXT,
              required: true,
              inputKind: 'radio',
              addQuestionTypeId: 'dropdown',
              options: createDefaultDropdownOptions().map((option, index) => ({
                ...option,
                id: `opt-${ts}-${index + 1}`,
              })),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          const questionKey = `${sectionId}:${newId}`;
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(questionKey);
          setQuestionSettingsByKey((settings) => ({
            ...settings,
            [questionKey]: getDefaultSettingsForQuestion('radio', 'dropdown'),
          }));
          return next;
        });
        showToast({ message: 'Drop-down Menu question added', variant: 'success' });
        return;
      }

      if (typeId === 'comment-box') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_COMMENT_BOX_QUESTION_TEXT,
              required: true,
              addQuestionTypeId: 'comment-box',
              options: [],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Comment Box question added', variant: 'success' });
        return;
      }

      if (typeId === 'single-row') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_SINGLE_ROW_QUESTION_TEXT,
              required: true,
              addQuestionTypeId: 'single-row',
              options: [],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Single Row Text question added', variant: 'success' });
        return;
      }

      if (typeId === 'email') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: `Question ${nextNum}`,
              required: true,
              addQuestionTypeId: 'email',
              options: [],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Email Address question added', variant: 'success' });
        return;
      }

      if (typeId === 'contact') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_CONTACT_INFORMATION_QUESTION_TEXT,
              required: true,
              addQuestionTypeId: 'contact',
              options: createDefaultContactInformationOptions().map((option, index) => ({
                ...option,
                id: `contact-field-${ts}-${index + 1}`,
              })),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Contact Information question added', variant: 'success' });
        return;
      }

      if (typeId === 'star-rating') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_STAR_RATING_QUESTION_TEXT,
              required: true,
              kind: 'star-rating',
              addQuestionTypeId: 'star-rating',
              options: [],
              matrix: createDefaultStarRatingMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Star Rating question added', variant: 'success' });
        return;
      }

      if (typeId === 'smiley-rating') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_SMILEY_RATING_QUESTION_TEXT,
              required: true,
              kind: 'smiley-rating',
              addQuestionTypeId: 'smiley-rating',
              options: [],
              smileyRating: createDefaultSmileyRatingData(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Smiley Rating question added', variant: 'success' });
        return;
      }

      if (typeId === 'thumbs') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_THUMBS_QUESTION_TEXT,
              required: true,
              kind: 'thumbs-up-down',
              addQuestionTypeId: 'thumbs',
              options: [],
              thumbsUpDown: createDefaultThumbsUpDownData(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Thumbs Up/Down question added', variant: 'success' });
        return;
      }

      if (typeId === 'text-slider') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_TEXT_SLIDER_QUESTION_TEXT,
              required: true,
              kind: 'text-slider',
              addQuestionTypeId: 'text-slider',
              options: [],
              matrix: createDefaultTextSliderMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Text Slider question added', variant: 'success' });
        return;
      }

      if (typeId === 'numeric-slider') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_NUMERIC_SLIDER_QUESTION_TEXT,
              required: true,
              kind: 'numeric-slider',
              addQuestionTypeId: 'numeric-slider',
              options: [],
              matrix: createDefaultNumericSliderMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Numeric Slider question added', variant: 'success' });
        return;
      }

      if (typeId === 'image-select-one') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_IMAGE_CHOOSER_SELECT_ONE_QUESTION_TEXT,
              required: true,
              kind: 'image-chooser-select-one',
              addQuestionTypeId: 'image-select-one',
              options: createDefaultImageChooserSelectOneOptions(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Image Chooser Select One question added', variant: 'success' });
        return;
      }

      if (typeId === 'image-select-many') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_IMAGE_CHOOSER_SELECT_MANY_QUESTION_TEXT,
              required: true,
              kind: 'image-chooser-select-many',
              addQuestionTypeId: 'image-select-many',
              options: createDefaultImageChooserSelectManyOptions(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Image Chooser Select Many question added', variant: 'success' });
        return;
      }

      if (typeId === 'image-rating') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_IMAGE_CHOOSER_RATING_QUESTION_TEXT,
              required: true,
              kind: 'image-chooser-rating',
              addQuestionTypeId: 'image-rating',
              options: [],
              matrix: createDefaultImageChooserRatingMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Image Chooser Rating question added', variant: 'success' });
        return;
      }

      if (typeId === 'rank-order') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_RANK_ORDER_QUESTION_TEXT,
              required: true,
              kind: 'rank-order',
              addQuestionTypeId: 'rank-order',
              options: createDefaultRankOrderOptions(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Rank Order question added', variant: 'success' });
        return;
      }

      if (typeId === 'constant-sum') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_CONSTANT_SUM_QUESTION_TEXT,
              required: true,
              kind: 'constant-sum',
              addQuestionTypeId: 'constant-sum',
              options: createDefaultConstantSumOptions(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Constant Sum question added', variant: 'success' });
        return;
      }

      if (typeId === 'drag-drop') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_DRAG_DROP_QUESTION_TEXT,
              required: true,
              kind: 'drag-drop',
              addQuestionTypeId: 'drag-drop',
              options: [],
              matrix: createDefaultDragDropMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Drag and Drop question added', variant: 'success' });
        return;
      }

      if (
        typeId === 'presentation' ||
        typeId === 'section-heading' ||
        typeId === 'section-subheading'
      ) {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        const toastLabel =
          typeId === 'presentation'
            ? 'Presentation Text'
            : typeId === 'section-heading'
              ? 'Section Heading'
              : 'Section Sub-Heading';
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: '',
              kind: typeId,
              addQuestionTypeId: typeId,
              options: [],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: `${toastLabel} added`, variant: 'success' });
        return;
      }

      if (typeId === 'multi-point') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSettingsTarget(null);
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_MULTI_POINT_QUESTION_TEXT,
              required: true,
              kind: 'multi-point-scales',
              addQuestionTypeId: 'multi-point',
              options: [],
              matrix: createDefaultMultiPointMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          const questionKey = `${sectionId}:${newId}`;
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(questionKey);
          setSurveyAgentOpen(false);
          setSettingsTarget({ sectionId, questionId: newId });
          setMultiPointSettingsByKey((settings) => ({
            ...settings,
            [questionKey]: DEFAULT_NEW_MULTI_POINT_QUESTION_SETTINGS,
          }));
          return next;
        });
        showToast({ message: 'Multi-Point Scales question added', variant: 'success' });
        return;
      }

      if (typeId === 'multi-select-matrix') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_MATRIX_MULTI_SELECT_QUESTION_TEXT,
              required: true,
              kind: 'matrix-multi-select',
              addQuestionTypeId: 'multi-select-matrix',
              options: [],
              matrix: createDefaultMatrixMultiSelectMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Basic Matrix Multi-Select question added', variant: 'success' });
        return;
      }

      if (typeId === 'spreadsheet') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_MATRIX_SPREADSHEET_QUESTION_TEXT,
              required: true,
              kind: 'matrix-spreadsheet',
              addQuestionTypeId: 'spreadsheet',
              options: [],
              matrix: createDefaultMatrixSpreadsheetMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Spreadsheet question added', variant: 'success' });
        return;
      }

      if (typeId === 'flex-matrix') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: `Question ${nextNum}`,
              required: true,
              kind: 'flex-matrix',
              addQuestionTypeId: 'flex-matrix',
              options: [],
              matrix: createDefaultFlexMatrix(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Complex Grid / Flex Matrix question added', variant: 'success' });
        return;
      }

      if (typeId === 'nps') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: `Question ${nextNum}`,
              required: true,
              kind: 'nps',
              addQuestionTypeId: 'nps',
              options: [],
              nps: {
                minLabel: DEFAULT_NPS_MIN_LABEL,
                maxLabel: DEFAULT_NPS_MAX_LABEL,
              },
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Net Promoter Score question added', variant: 'success' });
        return;
      }

      if (typeId === 'lookup-table') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_LOOKUP_TABLE_QUESTION_TEXT,
              required: true,
              kind: 'lookup-table',
              addQuestionTypeId: 'lookup-table',
              options: createDefaultLookupTableOptions(),
              lookupTable: createDefaultLookupTableData(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Lookup Table question added', variant: 'success' });
        return;
      }

      if (typeId === 'van-westendorp') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_VAN_WESTENDORP_QUESTION_TEXT,
              required: true,
              kind: 'van-westendorp',
              addQuestionTypeId: 'van-westendorp',
              options: [],
              vanWestendorp: createDefaultVanWestendorpData(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Van Westendorp question added', variant: 'success' });
        return;
      }

      if (typeId === 'conjoint') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_CONJOINT_QUESTION_TEXT,
              required: true,
              kind: 'conjoint',
              addQuestionTypeId: 'conjoint',
              options: [],
              conjoint: createDefaultConjointData(),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Conjoint question added', variant: 'success' });
        return;
      }

      if (typeId === 'listenai') {
        const insertError = getListenAiInsertError(sections, sectionId, insertIndex);
        if (insertError) {
          showToast({ message: insertError, variant: 'info' });
          return;
        }
        const ts = Date.now();
        const newId = `q-listenai-${ts}`;
        const questionNumber = nextVisibleQuestionNumber(sections);
        const newQuestion = createListenAiQuestion(newId, questionNumber);
        setSections((prev) =>
          prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          })
        );
        pendingScrollQuestionRef.current = { sectionId, questionId: newId };
        setSelectedQuestionKey(`${sectionId}:${newId}`);
        showToast({ message: 'Conversation question added', variant: 'success' });
        return;
      }

      if (typeId === 'deepdive') {
        if (!canAddDeepDiveAt(sections, sectionId, insertIndex)) {
          showToast({
            message: surveyHasDeepDiveEligibleTarget(sections)
              ? DEEPDIVE_PLACE_BELOW_TARGET_TOAST
              : 'Add a Single Select question before configuring DeepDive',
            variant: 'info',
          });
          return;
        }

        const existing = findDeepDiveFollowUpConfigQuestion(sections);
        if (existing) {
          const existingKey = `${existing.sectionId}:${existing.question.id}`;
          pendingScrollQuestionRef.current = {
            sectionId: existing.sectionId,
            questionId: existing.question.id,
          };
          setSelectedQuestionKey(existingKey);
          showToast({
            message: 'DeepDive is already configured for this survey',
            variant: 'info',
          });
          return;
        }

        const defaultTarget = pickDefaultDeepDiveTarget(sections, sectionId, insertIndex);
        const ts = Date.now();
        const newId = `q-deepdive-config-${ts}`;
        const questionNumber = nextVisibleQuestionNumber(sections);
        const newQuestion = createDeepDiveFollowUpConfigQuestion(
          newId,
          defaultTarget?.sectionId ?? '',
          defaultTarget?.questionId ?? '',
          questionNumber,
          { enabled: true }
        );

        setSections((prev) =>
          prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          })
        );
        pendingScrollQuestionRef.current = {
          sectionId,
          questionId: newId,
        };
        setSelectedQuestionKey(`${sectionId}:${newId}`);
        showToast({ message: 'DeepDive added', variant: 'success' });
        return;
      }

      if (typeId === 'captcha') {
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: DEFAULT_CAPTCHA_QUESTION_TEXT,
              required: true,
              addQuestionTypeId: 'captcha',
              options: [],
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: 'Captcha question added', variant: 'success' });
        return;
      }

      {
        const preview = getQuestionTypePreview(typeId, category, typeLabel);
        const ts = Date.now();
        const newId = `q-new-${ts}`;
        setSections((prev) => {
          const next = prev.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextNum = nextQuestionNumber(sec.questions);
            const newQuestion: SurveyQuestion = {
              id: newId,
              code: `Q${nextNum}`,
              number: nextNum,
              text: preview.question,
              required: true,
              addQuestionTypeId: typeId,
              options: (preview.options ?? []).map((label, index) => ({
                id: `opt-${ts}-${index + 1}`,
                label,
              })),
            };
            return {
              ...sec,
              questions: insertQuestionAtIndex(sec.questions, insertIndex, newQuestion),
            };
          });
          pendingScrollQuestionRef.current = {
            sectionId,
            questionId: newId,
          };
          setSelectedQuestionKey(`${sectionId}:${newId}`);
          return next;
        });
        showToast({ message: `${typeLabel} question added`, variant: 'success' });
      }
    },
    [sections, showToast]
  );

  const addQuestionExcludeTypeIds = useMemo(() => {
    const excluded: string[] = ['deepdive'];
    if (detail.survey.id !== RECAPTCHA_V3_SURVEY_ID) {
      excluded.push('captcha');
    }
    return excluded;
  }, [detail.survey.id]);

  const getAddQuestionExcludeTypeIds = useCallback(
    (_sectionId: string, _insertIndex: number): string[] => {
      return [...addQuestionExcludeTypeIds];
    },
    [addQuestionExcludeTypeIds]
  );

  return (
    <div
      className={`${styles.canvas} ${
        settingsQuestion ? styles.canvasWithSettings : ''
      }`}
    >
      <SurveyAgentSidebar
        open={surveyAgentOpen}
        surveyId={detail.survey.id}
        agentContext="workspace"
        placement="left"
        layout="inline"
        seedPrompt={agentSeedPrompt}
        onSeedPromptConsumed={() => setAgentSeedPrompt(null)}
        onSubmit={
          detail.survey.id === NEW_BLANK_SURVEY_ID
            ? handleBlankResearchAgentSubmit
            : undefined
        }
        onGenerated={
          detail.survey.id === NEW_BLANK_SURVEY_ID
            ? handleBlankResearchAgentGenerated
            : undefined
        }
        onClose={() => {
          setAgentSeedPrompt(null);
          setSurveyAgentOpen(false);
        }}
      />

      <div className={styles.canvasMain}>
      <div className={styles.workspace}>
        {!bulkEditModeEnabled ? (
          <div className={styles.titleCard}>
            <button type="button" className={styles.addLogoBtn} onClick={() => toast('Add logo')}>
              Add Logo
            </button>
            <h1 className={styles.title}>{detail.editorTitle}</h1>
          </div>
        ) : null}

        <div className={styles.addBlockRow}>
          {bulkEditModeEnabled ? (
            <WuButton size="sm" variant="secondary" onClick={handleAddBlock}>
              <span className="wm-add" />
              Add Block
            </WuButton>
          ) : (
            <SurveyWorkspaceQuickTools onAddBlock={handleAddBlock} />
          )}
        </div>

        {sections.map((section) => {
          const isEmptyBlock = section.questions.length === 0;
          const showBlockOptions = detail.survey.id !== AUDIO_INPUT_SURVEY_ID;

          return (
          <section key={section.id} className={styles.sectionCard}>
            <div className={styles.sectionBlockSurface}>
              <header className={styles.sectionHeader}>
                <SectionBlockBar
                  title={section.title}
                  bulkEditModeEnabled={bulkEditModeEnabled}
                  sectionChecked={isSectionChecked(section)}
                  onSectionCheckChange={(checked) =>
                    handleSectionCheckChange(section.id, checked)
                  }
                  showOptions={showBlockOptions}
                  loopingActive={Boolean(loopingBySectionId[section.id]?.enabled)}
                  onAction={(action) => handleSectionBlockMenuAction(section.id, action)}
                  heading
                />
              </header>

              <div
                className={`${styles.sectionQuestionCanvas} ${
                  isEmptyBlock ? styles.sectionQuestionCanvasEmpty : ''
                }`}
              >
                {isEmptyBlock ? (
                  <BlockEmptyState
                    sectionId={section.id}
                    excludeTypeIds={getAddQuestionExcludeTypeIds(section.id, 0)}
                    onSelect={handleAddQuestionSelect}
                    onBuildWithAi={() => {
                      setSettingsTarget(null);
                      setSurveyAgentOpen(true);
                    }}
                  />
                ) : (
                <div className={styles.sectionQuestionSheet}>
                  <AddQuestionToolbar
                    sectionId={section.id}
                    insertIndex={0}
                    hasPageBreak={hasPageBreakAtSlot(
                      pageBreakBySlotKey,
                      getPageBreakSlotKey(section.id, 0, section.questions)
                    )}
                    excludeTypeIds={getAddQuestionExcludeTypeIds(section.id, 0)}
                    onSelect={handleAddQuestionSelect}
                    onPageControl={handlePageControl}
                    onTogglePageBreak={() => handleTogglePageBreak(section.id, 0)}
                  />

                  {section.questions.map((question, questionIndex) => {
                    const questionKey = `${section.id}:${question.id}`;
                    const isSelected = selectedQuestionKey === questionKey;
                    const isMultiPoint = isMultiPointScalesQuestion(question);
                    const isMatrixMultiSelect = isMatrixMultiSelectQuestion(question);
                    const isMatrixSpreadsheet = isMatrixSpreadsheetQuestion(question);
                    const isFlexMatrix = isFlexMatrixQuestion(question);
                    const isNps = isNpsQuestion(question);
                    const isVanWestendorp = isVanWestendorpQuestion(question);
                    const isConjoint = isConjointQuestion(question);
                    const isLookupTable = isLookupTableQuestion(question);
                    const isDropdown = isDropdownQuestion(question);
                    const isCommentBox = isCommentBoxQuestion(question);
                    const isCaptcha = isCaptchaQuestion(question);
                    const isDeepDive = isDeepDiveConfigQuestion(question);
                    const isListenAi = isListenAiConfigQuestion(question);
                    const isSingleRowText = isSingleRowTextQuestion(question);
                    const isEmailAddress = isEmailAddressQuestion(question);
                    const isContactInformation = isContactInformationQuestion(question);
                    const isStarRating = isStarRatingQuestion(question);
                    const isSmileyRating = isSmileyRatingQuestion(question);
                    const isThumbsUpDown = isThumbsUpDownQuestion(question);
                    const isTextSlider = isTextSliderQuestion(question);
                    const isNumericSlider = isNumericSliderQuestion(question);
                    const isImageChooserSelectOne = isImageChooserSelectOneQuestion(question);
                    const isImageChooserSelectMany = isImageChooserSelectManyQuestion(question);
                    const isImageChooserRating = isImageChooserRatingQuestion(question);
                    const isRankOrder = isRankOrderQuestion(question);
                    const isConstantSum = isConstantSumQuestion(question);
                    const isDragDrop = isDragDropQuestion(question);
                    const isStaticContent = isStaticContentQuestion(question);
                    const isSelectOne = isSelectOneQuestion(question);
                    const multiPointSettings = getMultiPointSettings(questionKey);
                    const captchaSettings = getCaptchaSettings(questionKey);
                    const questionSettings = getQuestionSettings(question, questionKey);
                    const linkedCommunity = isMultiPoint
                      ? question.matrix?.rows.length
                        ? getMatrixLinkedCommunityDisplay(
                            multiPointSettings.communityId,
                            question.matrix.rows.map((row) => row.id),
                            multiPointSettings.rowProfileFieldIds
                          )
                        : getLinkedCommunityDisplay(multiPointSettings)
                      : getLinkedCommunityDisplay(questionSettings);
                    const deepDiveConfig = isDeepDive
                      ? readDeepDiveFollowUpQuestionConfig(question)
                      : null;
                    const listenAiConfig = isListenAi ? readListenAiConfig(question) : null;
                    const deepDiveAttached = hasDeepDiveAttachedToQuestion(
                      sections,
                      section.id,
                      question.id
                    );
                    const savedLogic = logicByQuestionKey[questionKey];
                    const questionOptionIds = (question.options ?? []).map((option) => option.id);
                    const dynamicTextOptionIds = getDynamicTextTargetIds(question);
                    const showHideOptionsApplied =
                      savedLogic != null &&
                      isShowHideOptionsLogicApplied(savedLogic, questionOptionIds);
                    const quotaControlApplied =
                      savedLogic != null &&
                      isQuotaControlConfigured(savedLogic, questionOptionIds);
                    const dynamicTextCommentsApplied =
                      savedLogic != null &&
                      isDynamicTextCommentsConfigured(savedLogic, dynamicTextOptionIds);
                    const dynamicTextEnabledByOptionId =
                      savedLogic != null
                        ? getDynamicTextEnabledByOptionId(savedLogic, dynamicTextOptionIds)
                        : {};
                    const extractionApplied =
                      savedLogic != null &&
                      !question.extractionSource &&
                      isExtractionLogicApplied(savedLogic);
                    const quotaOptionLabels =
                      savedLogic != null
                        ? getQuotaControlOptionLabels(savedLogic, questionOptionIds)
                        : {};
                    const extractionOptionLabels =
                      savedLogic != null && !question.extractionSource
                        ? getExtractionOptionLabels(
                            savedLogic,
                            question.code,
                            questionOptionIds
                          )
                        : {};
                    const extractionRowProps = question.extractionSource
                      ? {
                          extractionSource: question.extractionSource,
                          onModifyExtraction: () =>
                            handleModifyExtraction(
                              section.id,
                              question.extractionSource!.sourceQuestionId
                            ),
                          onExtractionSourceClick: () =>
                            handleExtractionSourceClick(
                              section.id,
                              question.extractionSource!.sourceQuestionId
                            ),
                        }
                      : {};
                    return (
                      <Fragment key={question.id}>
                        <div
                          id={`survey-question-${section.id}-${question.id}`}
                          className={`${styles.questionBlock} ${
                            question.inputKind === 'checkbox' ? styles.questionBlockSelectMany : ''
                          } ${isSelectOne ? styles.questionBlockSelectOne : ''} ${
                            isMultiPoint ? styles.questionBlockMultiPoint : ''
                          } ${isMatrixMultiSelect ? styles.questionBlockMatrixMultiSelect : ''} ${
                            isMatrixSpreadsheet ? styles.questionBlockMatrixSpreadsheet : ''
                          } ${isFlexMatrix ? styles.questionBlockFlexMatrix : ''} ${
                            isVanWestendorp ? styles.questionBlockVanWestendorp : ''
                          } ${isConjoint ? styles.questionBlockConjoint : ''}
                          } ${isDropdown ? styles.questionBlockDropdown : ''
                          } ${isCommentBox ? styles.questionBlockCommentBox : ''} ${
                            isCaptcha ? styles.questionBlockSingleRowText : ''
                          } ${isSingleRowText ? styles.questionBlockSingleRowText : ''} ${
                            isEmailAddress ? styles.questionBlockEmailAddress : ''
                          } ${isContactInformation ? styles.questionBlockContactInformation : ''} ${
                            isStarRating ? styles.questionBlockStarRating : ''
                          } ${isSmileyRating ? styles.questionBlockSmileyRating : ''} ${
                            isThumbsUpDown ? styles.questionBlockThumbsUpDown : ''
                          } ${isTextSlider ? styles.questionBlockTextSlider : ''} ${
                            isNumericSlider ? styles.questionBlockNumericSlider : ''
                          } ${
                            isImageChooserSelectOne ? styles.questionBlockImageChooserSelectOne : ''
                          } ${
                            isImageChooserSelectMany ? styles.questionBlockImageChooserSelectMany : ''
                          } ${
                            isImageChooserRating ? styles.questionBlockImageChooserRating : ''
                          } ${isRankOrder ? styles.questionBlockRankOrder : ''} ${
                            isConstantSum ? styles.questionBlockConstantSum : ''
                          } ${isDragDrop ? styles.questionBlockDragDrop : ''} ${
                            isStaticContent ? styles.questionBlockStaticContent : ''
                          } ${isDeepDive || isListenAi ? styles.questionBlockSingleRowText : ''} ${
                            isSelected ? styles.questionBlockSelected : ''
                          }`}
                        >
                          <div
                            className={styles.questionCodeColumn}
                            onClick={() => setSelectedQuestionKey(questionKey)}
                          >
                            {bulkEditModeEnabled ? (
                              <div
                                className={styles.questionBulkCheck}
                                onClick={(event) => event.stopPropagation()}
                              >
                                <WuCheckbox
                                  checked={Boolean(checkedQuestionKeys[questionKey])}
                                  onChange={(checked) =>
                                    handleQuestionCheckChange(questionKey, checked)
                                  }
                                  aria-label={`Select ${question.code}`}
                                />
                              </div>
                            ) : null}
                            <QuestionCodeField
                              sectionId={section.id}
                              question={question}
                              onCodeChange={handleQuestionCodeChange}
                            />
                          </div>
                          <div
                            className={styles.questionShell}
                            onClick={() => setSelectedQuestionKey(questionKey)}
                          >
                            {isListenAi && listenAiConfig ? (
                              <ListenAIQuestionRow
                                question={question}
                                sectionId={section.id}
                                sections={sections}
                                config={listenAiConfig}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onConfigChange={(next) =>
                                  handleListenAiConfigChange(question.id, next)
                                }
                              />
                            ) : isNps ? (
                              <NpsQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isLookupTable ? (
                              <LookupTableQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onEditLookupTable={() => toast('Edit lookup table')}
                                onBulkEdit={handleBulkEdit}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isDropdown ? (
                              <DropdownQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onBulkEdit={handleBulkEdit}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isDeepDive && deepDiveConfig ? (
                              <DeepDiveFollowUpQuestionRow
                                question={question}
                                sectionId={section.id}
                                sections={sections}
                                config={deepDiveConfig}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onConfigChange={handleDeepDiveConfigChange}
                              />
                            ) : isCaptcha ? (
                              <CaptchaQuestionRow
                                question={question}
                                sectionId={section.id}
                                recaptchaType={captchaSettings.recaptchaType}
                                captchaFeedbackStyle={captchaSettings.captchaFeedbackStyle}
                                showV2OnV3VerificationFailed={
                                  captchaSettings.showV2OnV3VerificationFailed
                                }
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isCommentBox ? (
                              <CommentBoxQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                enableLiveDictation={detail.survey.id === AUDIO_INPUT_SURVEY_ID}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onAddAnswerRow={() => toast('Add answer row')}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isSingleRowText ? (
                              <SingleRowTextQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                enableLiveDictation={detail.survey.id === AUDIO_INPUT_SURVEY_ID}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onAddAnswerRow={() => toast('Add answer row')}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isEmailAddress ? (
                              <EmailAddressQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                enableLiveDictation={detail.survey.id === AUDIO_INPUT_SURVEY_ID}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onAddAnswerRow={() => toast('Add answer row')}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isContactInformation ? (
                              <ContactInformationQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                enableLiveDictation={detail.survey.id === AUDIO_INPUT_SURVEY_ID}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onAddField={() => toast('Add contact field')}
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isStarRating && question.matrix ? (
                              <StarRatingQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                              />
                            ) : isSmileyRating && question.smileyRating ? (
                              <SmileyRatingQuestionRow
                                question={question}
                                smileyRating={question.smileyRating}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onSmileyOptionLabelChange={handleSmileyOptionLabelChange}
                              />
                            ) : isThumbsUpDown && question.thumbsUpDown ? (
                              <ThumbsUpDownQuestionRow
                                question={question}
                                thumbsUpDown={question.thumbsUpDown}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onThumbsChoiceLabelChange={handleThumbsChoiceLabelChange}
                              />
                            ) : isStaticContent ? (
                              <StaticContentQuestionRow
                                question={question}
                                sectionId={section.id}
                                variant={resolveStaticContentVariant(question)}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isDragDrop && question.matrix ? (
                              <DragDropQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixAnchorChange={handleMatrixAnchorChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                              />
                            ) : isConstantSum ? (
                              <ConstantSumQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onAddOption={handleAddOption}
                                onBulkEdit={handleBulkEdit}
                              />
                            ) : isRankOrder ? (
                              <RankOrderQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onAddOption={handleAddOption}
                                onBulkEdit={handleBulkEdit}
                              />
                            ) : isImageChooserRating && question.matrix ? (
                              <ImageChooserRatingQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onEditImage={() => toast('Edit image')}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                                onBulkEditColumns={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'columns',
                                  })
                                }
                              />
                            ) : isImageChooserSelectMany ? (
                              <ImageChooserSelectManyQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                dynamicTextEnabledByOptionId={dynamicTextEnabledByOptionId}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onEditImage={() => toast('Edit image')}
                                onAddOption={handleAddOption}
                                onOptionMenuAction={handleAnswerOptionMenuAction}
                                onBulkEdit={handleBulkEdit}
                              />
                            ) : isImageChooserSelectOne ? (
                              <ImageChooserSelectOneQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                dynamicTextEnabledByOptionId={dynamicTextEnabledByOptionId}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onEditImage={() => toast('Edit image')}
                                onAddOption={handleAddOption}
                                onOptionMenuAction={handleAnswerOptionMenuAction}
                                onBulkEdit={handleBulkEdit}
                              />
                            ) : isNumericSlider && question.matrix ? (
                              <NumericSliderQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixAnchorChange={handleMatrixAnchorChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                              />
                            ) : isTextSlider && question.matrix ? (
                              <TextSliderQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixAnchorChange={handleMatrixAnchorChange}
                                onMatrixColumnLabelChange={handleMatrixColumnLabelChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                                onBulkEditColumns={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'columns',
                                  })
                                }
                              />
                            ) : isVanWestendorp ? (
                              <VanWestendorpQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                              />
                            ) : isConjoint ? (
                              <ConjointQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onConjointChange={handleConjointChange}
                              />
                            ) : isFlexMatrix && question.matrix ? (
                              <FlexMatrixQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                forceResponseValidation={
                                  getQuestionValidation(
                                    question,
                                    `${section.id}:${question.id}`
                                  ).validationType === 'force-response'
                                }
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixColumnLabelChange={handleMatrixColumnLabelChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onAddColumn={handleAddFlexMatrixColumn}
                                onRemoveColumn={handleRemoveFlexMatrixColumn}
                                onColumnOptionsChange={handleFlexMatrixColumnOptionsChange}
                                onToggleExcludeFromValidation={
                                  handleToggleFlexMatrixColumnExcludeFromValidation
                                }
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                              />
                            ) : isMatrixSpreadsheet && question.matrix ? (
                              <MatrixSpreadsheetQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixColumnLabelChange={handleMatrixColumnLabelChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                                onBulkEditColumns={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'columns',
                                  })
                                }
                              />
                            ) : isMatrixMultiSelect && question.matrix ? (
                              <MatrixMultiSelectQuestionRow
                                question={question}
                                matrix={question.matrix}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixColumnLabelChange={handleMatrixColumnLabelChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                                onBulkEditColumns={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'columns',
                                  })
                                }
                              />
                            ) : isMultiPoint && question.matrix ? (
                              <MultiPointScalesQuestionRow
                                question={question}
                                matrix={question.matrix}
                                answerType={multiPointSettings.answerType}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                linkedCommunity={linkedCommunity}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onMatrixAnchorChange={handleMatrixAnchorChange}
                                onMatrixColumnLabelChange={handleMatrixColumnLabelChange}
                                onMatrixRowLabelChange={handleMatrixRowLabelChange}
                                onAddRow={handleAddMatrixRow}
                                onBulkEditRows={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'rows',
                                  })
                                }
                                onBulkEditColumns={(secId, qId) =>
                                  setBulkEditMatrixTarget({
                                    sectionId: secId,
                                    questionId: qId,
                                    target: 'columns',
                                  })
                                }
                              />
                            ) : isSelectOne ? (
                              <SelectOneQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                dynamicTextEnabledByOptionId={dynamicTextEnabledByOptionId}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                quotaOptionLabels={quotaOptionLabels}
                                extractionOptionLabels={extractionOptionLabels}
                                linkedCommunity={linkedCommunity}
                                hasDeepDiveAttached={deepDiveAttached}
                                {...extractionRowProps}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onAddOption={handleAddOption}
                                onBulkEdit={handleBulkEdit}
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onOptionMenuAction={handleAnswerOptionMenuAction}
                                onOpenGroupEditor={(sectionId, questionId) =>
                                  setAssignGroupTarget({
                                    sectionId,
                                    questionId,
                                    focusOptionId: '',
                                  })
                                }
                                onReorderOptions={handleReorderOptions}
                              />
                            ) : question.inputKind === 'checkbox' ? (
                              <SelectManyQuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                dynamicTextEnabledByOptionId={dynamicTextEnabledByOptionId}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                quotaOptionLabels={quotaOptionLabels}
                                extractionOptionLabels={extractionOptionLabels}
                                linkedCommunity={linkedCommunity}
                                hasDeepDiveAttached={deepDiveAttached}
                                {...extractionRowProps}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onAddOption={handleAddOption}
                                onBulkEdit={handleBulkEdit}
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                                onOptionMenuAction={handleAnswerOptionMenuAction}
                                onOpenGroupEditor={(sectionId, questionId) =>
                                  setAssignGroupTarget({
                                    sectionId,
                                    questionId,
                                    focusOptionId: '',
                                  })
                                }
                                onReorderOptions={handleReorderOptions}
                              />
                            ) : (
                              <QuestionRow
                                question={question}
                                sectionId={section.id}
                                showHideOptionsApplied={showHideOptionsApplied}
                                dynamicTextCommentsApplied={dynamicTextCommentsApplied}
                                dynamicTextEnabledByOptionId={dynamicTextEnabledByOptionId}
                                extractionApplied={extractionApplied}
                                quotaControlApplied={quotaControlApplied}
                                quotaOptionLabels={quotaOptionLabels}
                                extractionOptionLabels={extractionOptionLabels}
                                linkedCommunity={linkedCommunity}
                                hasDeepDiveAttached={deepDiveAttached}
                                {...extractionRowProps}
                                onAction={(label) =>
                                  toast(`${label}: ${plainTextFromRichValue(question.text)}`)
                                }
                                onMenuAction={(action) =>
                                  handleQuestionMenuAction(section.id, question.id, action)
                                }
                                onOpenLogic={() => handleOpenLogic(section.id, question.id)}
                                onOpenSettings={() =>
                                  handleOpenSettings(section.id, question.id)
                                }
                                onOpenValidation={() =>
                                  handleOpenValidation(section.id, question.id)
                                }
                                onQuestionTextChange={handleQuestionTextChange}
                                onOptionLabelChange={handleOptionLabelChange}
                              />
                            )}
                          </div>
                        </div>

                        <AddQuestionToolbar
                          sectionId={section.id}
                          insertIndex={questionIndex + 1}
                          hasPageBreak={hasPageBreakAtSlot(
                            pageBreakBySlotKey,
                            getPageBreakSlotKey(section.id, questionIndex + 1, section.questions)
                          )}
                          excludeTypeIds={getAddQuestionExcludeTypeIds(
                            section.id,
                            questionIndex + 1
                          )}
                          onSelect={handleAddQuestionSelect}
                          onPageControl={handlePageControl}
                          onTogglePageBreak={() =>
                            handleTogglePageBreak(section.id, questionIndex + 1)
                          }
                        />
                      </Fragment>
                    );
                  })}
                </div>
                )}
              </div>

              {isEmptyBlock ? (
                <footer className={styles.sectionFooter}>
                  <SectionBlockBar
                    title={section.title}
                    bulkEditModeEnabled={bulkEditModeEnabled}
                    sectionChecked={isSectionChecked(section)}
                    onSectionCheckChange={(checked) =>
                      handleSectionCheckChange(section.id, checked)
                    }
                    showOptions={showBlockOptions}
                    loopingActive={Boolean(loopingBySectionId[section.id]?.enabled)}
                    onAction={(action) => handleSectionBlockMenuAction(section.id, action)}
                  />
                </footer>
              ) : null}
            </div>
          </section>
          );
        })}

        <div className={styles.addBlockRow}>
          {bulkEditModeEnabled ? (
            <WuButton size="sm" variant="secondary" onClick={handleAddBlock}>
              <span className="wm-add" />
              Add Block
            </WuButton>
          ) : (
            <SurveyWorkspaceQuickTools onAddBlock={handleAddBlock} />
          )}
        </div>

        <div className={styles.workspaceFooterBar} aria-label="Survey footer and thank you page">
          <button
            type="button"
            className={styles.workspaceFooterLink}
            onClick={() => toast('Edit Footer')}
          >
            Edit Footer
          </button>
          <button
            type="button"
            className={styles.workspaceFooterLink}
            onClick={() => toast('Thank You Page')}
          >
            Thank You Page
          </button>
        </div>
      </div>
      </div>

      {!surveyAgentOpen ? (
        <button
          type="button"
          className={styles.surveyAgentFab}
          aria-label="Open research agent"
          title="Open research agent"
          onClick={() => {
            setSettingsTarget(null);
            setSurveyAgentOpen(true);
          }}
        >
          <span className={`wc-ai ${styles.surveyAgentFabIcon}`} aria-hidden />
        </button>
      ) : null}

      {settingsQuestion && settingsQuestionKey && settingsTarget ? (
        isCaptchaQuestion(settingsQuestion) ? (
          <CaptchaQuestionSettingsPanel
            settings={getCaptchaSettings(settingsQuestionKey)}
            onChange={(next) => handleCaptchaSettingsChange(settingsQuestionKey, next)}
            onClose={() => setSettingsTarget(null)}
          />
        ) : isMultiPointScalesQuestion(settingsQuestion) ? (
          <MultiPointScalesSettingsPanel
            settings={getMultiPointSettings(settingsQuestionKey)}
            onChange={(next) => handleMultiPointSettingsChange(settingsQuestionKey, next)}
            onClose={() => setSettingsTarget(null)}
            matrixRows={settingsQuestion.matrix?.rows}
            dynamicTextCommentsEnabled={
              logicByQuestionKey[settingsQuestionKey] != null &&
              isDynamicTextCommentsConfigured(
                logicByQuestionKey[settingsQuestionKey],
                getDynamicTextTargetIds(settingsQuestion)
              )
            }
          />
        ) : isListenAiConfigQuestion(settingsQuestion) && settingsListenAiConfig && settingsTarget ? (
          <ListenAIQuestionSettingsPanel
            config={settingsListenAiConfig}
            onChange={(next) => handleListenAiConfigChange(settingsTarget.questionId, next)}
            onClose={() => setSettingsTarget(null)}
          />
        ) : isDeepDiveConfigQuestion(settingsQuestion) && settingsDeepDiveConfig && settingsTarget ? (
          <DeepDiveQuestionSettingsPanel
            question={settingsQuestion}
            sections={sections}
            config={settingsDeepDiveConfig}
            onChange={handleDeepDiveConfigChange}
            onClose={() => setSettingsTarget(null)}
          />
        ) : (
          <QuestionSettingsPanel
            question={settingsQuestion}
            settings={getQuestionSettings(settingsQuestion, settingsQuestionKey)}
            onChange={(next) =>
              handleSettingsChange(settingsQuestionKey, next, settingsQuestion)
            }
            onClose={() => setSettingsTarget(null)}
          />
        )
      ) : null}

      {logicQuestion && logicQuestionKey && logicTarget ? (
        <QuestionLogicModal
          open={logicTarget !== null}
          onOpenChange={(open) => {
            if (!open) setLogicTarget(null);
          }}
          question={logicQuestion}
          allQuestions={allQuestions}
          sections={sections}
          surveyId={detail.survey.id}
          loopContextByQuestionId={logicLoopContexts}
          initialState={getQuestionLogic(logicQuestionKey, logicQuestion)}
          onSave={(state) =>
            handleLogicSave(logicTarget.sectionId, logicTarget.questionId, state)
          }
          cardsCarouselEnabled={
            isMultiPointScalesQuestion(logicQuestion) &&
            isCardsCarouselPreview(getMultiPointSettings(logicQuestionKey))
          }
          onSwitchToMatrixLayout={() => {
            if (!logicQuestionKey) return;
            handleMultiPointSettingsChange(logicQuestionKey, {
              ...getMultiPointSettings(logicQuestionKey),
              layout: 'matrix',
            });
            showToast({ message: 'Switched to Matrix layout', variant: 'success' });
          }}
        />
      ) : null}

      {validationQuestion && validationQuestionKey && validationTarget ? (
        <QuestionValidationModal
          open={validationTarget !== null}
          onOpenChange={(open) => {
            if (!open) setValidationTarget(null);
          }}
          required={validationQuestion.required}
          initialState={getQuestionValidation(validationQuestion, validationQuestionKey)}
          onApply={(state) =>
            handleValidationApply(
              validationTarget.sectionId,
              validationTarget.questionId,
              state
            )
          }
        />
      ) : null}

      <BulkEditLinesModal
        open={bulkEditMatrixTarget !== null && bulkEditMatrixQuestion?.matrix !== undefined}
        title={
          bulkEditMatrixTarget?.target === 'columns' ? 'Bulk Edit Columns' : 'Bulk Edit Rows'
        }
        fieldLabel={
          bulkEditMatrixTarget?.target === 'columns'
            ? 'Columns — one per line'
            : 'Rows — one per line'
        }
        lines={
          bulkEditMatrixTarget?.target === 'columns'
            ? (bulkEditMatrixQuestion?.matrix?.columns.map((column) =>
                plainTextFromRichValue(column.label)
              ) ?? [])
            : (bulkEditMatrixQuestion?.matrix?.rows.map((row) =>
                plainTextFromRichValue(row.label)
              ) ?? [])
        }
        onOpenChange={(open) => {
          if (!open) setBulkEditMatrixTarget(null);
        }}
        onSave={handleBulkEditMatrixSave}
      />

      <BulkEditOptionsModal
        open={bulkEditTarget !== null && bulkEditQuestion !== undefined}
        onOpenChange={(open) => {
          if (!open) setBulkEditTarget(null);
        }}
        optionLabels={
          bulkEditQuestion
            ? serializeOptionsForBulkEdit(bulkEditQuestion.options, plainTextFromRichValue)
                .split('\n')
                .filter(Boolean)
            : []
        }
        otherOption={
          bulkEditQuestion ? questionHasOtherOption(bulkEditQuestion) : false
        }
        notApplicableOption={
          bulkEditQuestion ? questionHasNotApplicableOption(bulkEditQuestion) : false
        }
        onSave={handleBulkEditSave}
      />

      <AssignOptionGroupModal
        open={assignGroupTarget !== null && assignGroupQuestion !== undefined}
        onOpenChange={(open) => {
          if (!open) setAssignGroupTarget(null);
        }}
        initialGroupLabel={assignGroupTarget?.groupLabel}
        focusOptionId={assignGroupTarget?.focusOptionId}
        options={
          assignGroupQuestion?.options.map((option) => ({
            id: option.id,
            label: plainTextFromRichValue(option.label) || option.label,
            groupLabel: option.groupLabel,
          })) ?? []
        }
        onSave={handleAssignOptionGroupSave}
      />

      <LookupTableBulkConversionModal
        open={lookupTableBulkConversionOpen}
        onOpenChange={(open) => {
          setLookupTableBulkConversionOpen(open);
          if (!open) {
            setPendingLookupTableBulkConversion(null);
            setLookupTableBulkConversionConflicts([]);
          }
        }}
        conflicts={lookupTableBulkConversionConflicts}
        canSaveAsLookupTable={
          lookupTableBulkConversionOpen && lookupTableBulkConversionConflicts.length === 0
        }
        onRemoveLogic={handleRemoveLookupTableConflict}
        onSaveAsLookupTable={handleSaveAsLookupTable}
      />

      <BlockFlowModal open={blockFlowOpen} onOpenChange={setBlockFlowOpen} />

      <LoopingModal
        open={loopingSectionId !== null}
        onOpenChange={(open) => {
          if (!open) setLoopingSectionId(null);
        }}
        section={sections.find((item) => item.id === loopingSectionId) ?? null}
        sections={sections}
        initialState={
          loopingSectionId ? loopingBySectionId[loopingSectionId] ?? null : null
        }
        onSave={(sectionId, nextState) => {
          setLoopingBySectionId((prev) => {
            if (!nextState) {
              const { [sectionId]: _removed, ...rest } = prev;
              return rest;
            }
            return { ...prev, [sectionId]: nextState };
          });
        }}
      />

      <ReorderQuestionsModal
        open={reorderTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReorderTarget(null);
        }}
        sections={sections}
        onApply={setSections}
        focusSectionId={reorderTarget?.sectionId}
        focusQuestionId={reorderTarget?.questionId}
      />

      <ConfirmModal
        open={deleteQuestionTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteQuestionTarget(null);
        }}
        title="Delete question?"
        description="This question will be removed from the survey. This action cannot be undone in this prototype."
        confirmLabel="Delete"
        variant="critical"
        onConfirm={handleConfirmDeleteQuestion}
      />
    </div>
  );
}
