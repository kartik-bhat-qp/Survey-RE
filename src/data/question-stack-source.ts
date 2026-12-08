import { getQuestionsBySurvey, type SurveyQuestion } from './mock-survey-questions';
import { autoMapAnswers, isStackEligible, STACK_DEMO_FOLLOWUP_SURVEY_ID, STACK_DEMO_SURVEY_ID, validateMetricGroup, syntheticStackResponses, type QuestionStack, type StackResponse } from './question-stacks';
import { readCreatedSurveyStacks, type PrototypeSurveyStack } from './prototype-survey-stacks';
import { MOCK_SURVEYS } from './mock-survey-folders';
import { mapFieldQuestion, autoMapSource, type MappedStackField, type StackSource } from './survey-stack-model';
import type { DashboardActiveFilter, DashboardFilterQuestion } from './mock-dashboard-filters';

const builtInNames = ['Customer Experience Portfolio', 'Market Insights Program', 'Brand Health Benchmark',
  'Product Feedback Initiative', 'Employee Engagement Suite', 'Executive Pulse Tracker', 'Compliance Readiness Review'];

const demoWaveIds = [STACK_DEMO_SURVEY_ID, STACK_DEMO_FOLLOWUP_SURVEY_ID] as const;
const demoWaves = [
  { id: demoWaveIds[0], name: 'Baseline wave' },
  { id: demoWaveIds[1], name: 'Follow-up wave' },
];
const [baselineQuestions, followupQuestions] = demoWaves.map(wave => getQuestionsBySurvey(wave.id));
export const demoSurveyStack: PrototypeSurveyStack = {
  id: 9900, name: 'Service experience across waves', createdOn: '2026-10-30', completedResponses: 218,
  sourceIds: [...demoWaveIds], sourceNames: [demoWaves[0].name, demoWaves[1].name], sources: demoWaves,
  fields: [],
  mappedFields: ['Support speed', 'Staff helpfulness'].map((label, index) => {
    const baseline = baselineQuestions[index];
    const followup = followupQuestions[index];
    const answers = [...baselineQuestions[0].options!];
    return {
      id: baseline.code, label, type: baseline.type, answers,
      sources: {
        [baseline.surveyId]: { questionId: baseline.id, answers: autoMapAnswers(answers, baseline.options!) },
        [followup.surveyId]: { questionId: followup.id, answers: autoMapAnswers(answers, followup.options!) },
      },
    };
  }),
};

export function readQuestionStackSources(): PrototypeSurveyStack[] {
  if (typeof window === 'undefined') return [];
  let hidden: number[], saved: PrototypeSurveyStack[];
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('survey-re:hidden-survey-stacks') ?? '[]');
    hidden = Array.isArray(stored) ? stored : [];
    saved = readCreatedSurveyStacks();
  } catch { return []; }
  const builtIn = builtInNames.map((name, i): PrototypeSurveyStack => ({
    id: i + 1, name, createdOn: '2026-05-05', completedResponses: 6,
    sourceIds: [MOCK_SURVEYS[0].id, MOCK_SURVEYS[1].id],
    sourceNames: [MOCK_SURVEYS[0].name, MOCK_SURVEYS[1].name], fields: [],
  }));
  return [...[...builtIn, demoSurveyStack].filter(item => !saved.some(stack => stack.id === item.id)), ...saved]
    .filter(item => !hidden.includes(item.id));
}

export function getSurveyStackWaves(stack: PrototypeSurveyStack): StackSource[] {
  return stack.sources ?? stack.sourceIds?.map((id, index) => ({ id, name: stack.sourceNames[index] })) ?? [];
}

export function getSurveyStackFields(stack: PrototypeSurveyStack, waves = getSurveyStackWaves(stack)): MappedStackField[] {
  if (stack.mappedFields) return stack.mappedFields;
  if (!waves.length) return [];
  const first = waves[0];
  const base = stack.fields.length
    ? stack.fields.map(field => ({
        id: String(field.id), label: field.fieldLabel, choices: [field.sourceOneValue, field.sourceTwoValue], matches: field.optionMatches,
      }))
    : getQuestionsBySurvey(first.id).map(question => ({
        id: `source-${question.id}`, label: question.text, choices: [String(question.id)], matches: [],
      }));
  return base.map(item => {
    let field: MappedStackField = { id: item.id, label: item.label, answers: [], sources: {} };
    waves.forEach((wave, index) => {
      const questions = getQuestionsBySurvey(wave.id);
      if (!stack.fields.length && index > 0) {
        field = autoMapSource(field, wave.id, questions);
        return;
      }
      const choice = item.choices[index];
      const question = questions.find(q => String(q.id) === choice || (choice === 'gender' && q.code === 'Q1'));
      if (!question) return;
      field = mapFieldQuestion(field, wave.id, question);
      if (index === 1 && item.matches.length) {
        field.sources[wave.id].answers = item.matches.map(label => question.options?.indexOf(label) ?? -1);
      }
    });
    return { ...field, label: item.label };
  });
}

// Project stable string field IDs into the numeric question catalogue used by the picker.
function projectedFieldId(key: string): number {
  let upper = 5381;
  let lower = 0;
  for (const char of key) {
    const code = char.codePointAt(0)!;
    upper = (Math.imul(upper, 33) ^ code) & 0x3ffffff;
    lower = (Math.imul(lower, 65599) + code) & 0x3ffffff;
  }
  return upper * 0x4000000 + lower + 1;
}

export function resolveStackSource(stack: QuestionStack, catalog?: PrototypeSurveyStack[]) {
  if (stack.surveyStackId === undefined) {
    const questions = getQuestionsBySurvey(stack.surveyId);
    return { questions, waves: [], name: stack.surveyName, available: stack.surveyId > 0 && questions.length > 0, rows: () => syntheticStackResponses(questions) };
  }
  const parent = (catalog ?? readQuestionStackSources()).find(item => item.id === stack.surveyStackId);
  const waves = parent ? getSurveyStackWaves(parent) : [];
  const fields = parent ? getSurveyStackFields(parent, waves) : [];
  const projected = fields.flatMap((field, index) => {
    if (!field.type || !field.answers.length || !waves.some(wave => {
      const mapping = field.sources[wave.id];
      return mapping?.questionId != null && mapping.answers.some(answer => answer >= 0);
    })) return [];
    const question: SurveyQuestion = {
      id: projectedFieldId(field.id), surveyId: stack.surveyId, code: `F${index + 1}`,
      text: field.label, type: field.type, options: field.answers,
    };
    return [{ field, question }];
  });
  const questions = projected.map(({ question }) => question);
  const rows = () => waves.flatMap((wave, waveIndex) => syntheticStackResponses(getQuestionsBySurvey(wave.id), waveIndex).map(row => ({
    ...row, id: `${wave.id}:${row.id}`, wave: wave.name,
    answers: Object.fromEntries(projected.map(({ field, question }) => {
      const mapping = field.sources[wave.id];
      const answer = row.answers[mapping?.questionId ?? -1];
      const target = answer == null ? -1 : mapping?.answers.indexOf(answer) ?? -1;
      return [question.id, target >= 0 ? target : null];
    })),
  })));
  return { questions, waves, name: parent?.name, available: Boolean(parent && waves.length), rows };
}

export function stackFilterQuestions(stack: QuestionStack): DashboardFilterQuestion[] {
  const source = resolveStackSource(stack);
  if (!source.available) return [];
  const prefix = `question-stack:${stack.id}:`;
  return [
    ...source.questions.filter(isStackEligible).map(question => ({
      id: `${prefix}field:${question.id}`, label: `${stack.name} · ${question.text}`, values: question.options!,
    })),
    ...stack.groups.filter(group => !validateMetricGroup(group, source.questions, stack.surveyId)).map(group => ({
      id: `${prefix}group:${group.id}`, label: `${stack.name} · ${group.name} (mapped answers)`, values: group.labels,
    })),
    ...(source.waves.length ? [{ id: `${prefix}wave`, label: `${stack.name} · Survey wave`, values: [...new Set(source.waves.map(wave => wave.name))] }] : []),
  ];
}

export function filterStackResponses(stack: QuestionStack, questions: SurveyQuestion[], rows: StackResponse[], filter?: DashboardActiveFilter) {
  if (!filter) return rows;
  const { startDate, endDate } = filter.dateSelection ?? {};
  const status = filter.responseStatus === 'partial' ? 'incomplete' : filter.responseStatus;
  const scoped = rows.filter(row => (!startDate || row.date >= startDate) && (!endDate || row.date <= endDate)
    && (!status || status === 'all' || row.status === status));
  if (!filter.hasCriteria || !filter.questionId || !filter.value) return scoped;
  const prefix = `question-stack:${stack.id}:`;
  if (!filter.questionId.startsWith(prefix)) return null;
  const field = filter.questionId.slice(prefix.length);
  const question = questions.find(item => field === `field:${item.id}`);
  const group = stack.groups.find(item => field === `group:${item.id}`);
  if (!question && !group && field !== 'wave') return null;
  if (group && validateMetricGroup(group, questions, stack.surveyId)) return null;
  const options = group?.labels ?? question?.options;
  const target = options?.indexOf(filter.value);
  if (options && (target === undefined || target < 0)) return null;
  return scoped.filter(row => {
    const answers = group ? group.questionIds.flatMap(id => {
      const raw = row.answers[id];
      const mapped = raw == null ? undefined : group.mappings[id]?.[raw];
      return mapped === undefined || mapped < 0 ? [] : [mapped];
    }) : question && row.answers[question.id] != null ? [row.answers[question.id]] : [];
    if (field !== 'wave' && !answers.length) return false;
    const matches = field === 'wave' ? row.wave === filter.value : answers.includes(target!);
    return filter.operator === 'is-not' ? !matches : matches;
  });
}
