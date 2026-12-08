/** Question Stack domain rules. All response rows in this prototype are synthetic. */
export interface StackQuestion {
  id: number; surveyId: number; code: string; text: string; type: string; options?: string[];
}
export interface MetricGroup {
  id: string; name: string; questionIds: number[];
  labels: string[]; scores: number[];
  /** source option index -> canonical option index, -1 means not mapped */
  mappings: Record<string, number[]>;
}
export interface QuestionStack {
  id: string; name: string; surveyId: number; surveyName: string; createdOn: string;
  surveyStackId?: number;
  groups: MetricGroup[];
}
export type StackChart = 'bar' | 'gauge' | 'semi-circle' | 'stat-metric' | 'tabular' |
  'scoring-trend' | 'scoring-donut' | 'benchmark' | 'heat-map' | 'advanced-heatmap';
export type StackScoring = 'nps' | 'ces' | 'csat' | 'mean';
export type StackHeatmapMode = 'distribution' | 'mean' | 'top-box';
export interface QuestionStackWidgetConfig {
  tabId?: string; stackId: string; groupIds: string[]; chart: StackChart;
  scoring?: StackScoring; heatmapMode?: StackHeatmapMode;
}
export const STACK_SCORING: Record<StackScoring, string> = {
  nps: 'Net promoter score', ces: 'Customer effort score', csat: 'Customer satisfaction score', mean: 'Mean',
};
const ALL_STACK_SCORING: StackScoring[] = ['nps', 'ces', 'csat', 'mean'];
export function stackScoringOptions(chart: StackChart): StackScoring[] {
  if (chart === 'gauge' || chart === 'scoring-trend') return ALL_STACK_SCORING;
  if (chart === 'scoring-donut' || chart === 'benchmark') return ['nps', 'ces', 'csat'];
  return [];
}
export function effectiveStackScoring(chart: StackChart, scoring?: StackScoring): StackScoring {
  const options = stackScoringOptions(chart);
  return scoring && options.includes(scoring) ? scoring : options[0] ?? 'mean';
}
export const STACK_CHARTS: {id: StackChart; name: string}[] = [
  {id:'bar',name:'Bar'}, {id:'gauge',name:'Gauge'}, {id:'semi-circle',name:'Semi-circle'},
  {id:'stat-metric',name:'Numeric display'}, {id:'tabular',name:'Statistical table'},
  {id:'scoring-trend',name:'Scoring Trend'}, {id:'scoring-donut',name:'Scoring Donut'}, {id:'benchmark',name:'Benchmark'},
  {id:'heat-map',name:'Heat map'}, {id:'advanced-heatmap',name:'Advanced Heatmap'},
];
export const STACK_DEMO_SURVEY_ID = 9901;
export const STACK_DEMO_FOLLOWUP_SURVEY_ID = 9902;
const scale = ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'];
export const STACK_DEMO_QUESTIONS: StackQuestion[] = Array.from({length: 24}, (_, i) => ({
  id: 9901000 + i, surveyId: STACK_DEMO_SURVEY_ID, code: `CSAT${i + 1}`, type: 'Single Select',
  text: `How satisfied are you with ${['support speed','staff helpfulness','issue resolution','product quality','ease of use','value for money','delivery speed','order accuracy','onboarding','communication','reliability','availability','billing','returns','documentation','self-service','mobile experience','website navigation','account management','follow-up','accessibility','personalization','security','overall service'][i]}?`,
  options: i === 1 ? [...scale].reverse() : i === 2 ? ['Very poor','Poor','Fair','Good','Excellent'] : [...scale],
}));
export function isStackEligible(q: StackQuestion): boolean {
  return (q.type === 'Single Select' || (q.type === 'NPS' && q.options?.length === 11)) && (q.options?.length ?? 0) >= 2;
}
export function compatibleStackQuestions(questions: StackQuestion[], ids: number[]): StackQuestion[] {
  const first = questions.find(q => ids.includes(q.id));
  return questions.filter(q => isStackEligible(q) && (!first || q.options!.length === first.options!.length));
}
export function autoMapAnswers(source: string[], labels: string[]): number[] {
  const used = new Set<number>();
  return source.map(option => {
    const index = labels.findIndex(label => label.trim().toLowerCase() === option.trim().toLowerCase());
    if (index < 0 || used.has(index)) return -1;
    used.add(index); return index;
  });
}
export function setAnswerMapping(values: number[], sourceIndex: number, targetIndex: number): number[] {
  return values.map((value, index) => index === sourceIndex ? targetIndex : targetIndex >= 0 && value === targetIndex ? -1 : value);
}
/** Keep the first selected question fixed and rebase retained mappings if it changes. */
export function alignMetricGroupBaseline(group: MetricGroup, questions: StackQuestion[]): MetricGroup {
  const baseline = questions.find(q => q.id === group.questionIds[0]);
  if (!baseline?.options) return group;
  const previous = group.mappings[baseline.id] ?? autoMapAnswers(baseline.options, group.labels);
  const oldToBaseline = new Map<number, number>();
  previous.forEach((target, index) => {
    if (target >= 0 && previous.filter(value => value === target).length === 1) oldToBaseline.set(target, index);
  });
  return {
    ...group,
    labels: [...baseline.options],
    scores: baseline.options.map((_, index) => previous[index] >= 0 && previous[index] < group.scores.length ? group.scores[previous[index]] : index + 1),
    mappings: Object.fromEntries(group.questionIds.map(id => {
      if (id === baseline.id) return [id, baseline.options!.map((_, index) => index)];
      const q = questions.find(question => question.id === id);
      const old = group.mappings[id];
      const exact = autoMapAnswers(q?.options ?? [], baseline.options!);
      return [id, (q?.options ?? []).map((_, index) => {
        const target = old?.[index];
        if (target !== undefined && target < 0) return -1;
        return (target === undefined ? undefined : oldToBaseline.get(target)) ?? exact[index] ?? -1;
      })];
    })),
  };
}
export function validateMetricGroup(group: MetricGroup, questions: StackQuestion[], surveyId: number): string | null {
  if (!group.name.trim()) return 'Enter a metric group name.';
  if (group.questionIds.length < 2) return 'Please select at least 2 questions.';
  if (group.questionIds.length > 20) return 'Only 20 questions can be stacked within a metric group.';
  if (new Set(group.questionIds).size !== group.questionIds.length) return 'Each question can appear only once in a metric group.';
  if (group.labels.length < 2 || group.labels.some(label => !label.trim()) || new Set(group.labels.map(label => label.trim().toLowerCase())).size !== group.labels.length) return 'Enter unique, non-empty common answer labels.';
  if (group.scores.length !== group.labels.length || group.scores.some(score => !Number.isFinite(score))) return 'Enter a numeric score for every common answer.';
  for (const id of group.questionIds) {
    const q = questions.find(question => question.id === id);
    if (!q || q.surveyId !== surveyId || !isStackEligible(q) || q.options!.length !== group.labels.length) return 'Select compatible questions from this data source.';
    const mapping = group.mappings[id];
    if (!mapping || mapping.length !== group.labels.length || mapping.some(index => !Number.isInteger(index) || index < 0 || index >= group.labels.length) || new Set(mapping).size !== group.labels.length) return 'Map every answer once to the common scale before saving.';
  }
  return null;
}
export interface StackResponse { id: string; date: string; status: 'completed' | 'incomplete'; answers: Record<string, number | null>; wave?: string; }
export function syntheticStackResponses(questions: StackQuestion[], waveIndex?: number): StackResponse[] {
  return Array.from({length: 120}, (_, i) => ({
    id: `demo-${i + 1}`, date: `2026-${String(waveIndex === undefined ? 9 : 9 + (waveIndex + Math.floor(i / 40)) % 4).padStart(2,'0')}-${String(i % 28 + 1).padStart(2,'0')}`, status: i % 11 === 0 ? 'incomplete' : 'completed',
    answers: Object.fromEntries(questions.map(q => [q.id, (i + q.id) % 9 === 0 ? null : ((i * 7 + q.id * 3 + Math.floor(i / 5)) % (q.options?.length || 1))])),
  }));
}
export function scoreStackGroup(group: MetricGroup, stats: ReturnType<typeof poolMetricGroup>, scoring: StackScoring) {
  if (!stats.n || scoring === 'mean') return { value: stats.mean, negative: 0, neutral: 0, positive: 0 };
  const scores = [...new Set(group.scores)].sort((a, b) => a - b);
  const low = scoring === 'nps' && scores.length === 11 ? scores[6] : scores[Math.max(0, scores.length - 3)];
  const high = scoring === 'nps' && scores.length === 11 ? scores[9] : scores.at(-1)!;
  const buckets = { negative: 0, neutral: 0, positive: 0 };
  group.scores.forEach((score, index) => {
    buckets[score >= high ? 'positive' : score <= low ? 'negative' : 'neutral'] += stats.counts[index];
  });
  const numerator = buckets.positive - (scoring === 'csat' ? 0 : buckets.negative);
  return { value: 100 * numerator / stats.n, ...buckets };
}
export function poolMetricGroup(group: MetricGroup, rows: StackResponse[]) {
  const counts = group.labels.map(() => 0); const values: number[] = []; const respondents = new Set<string>();
  for (const row of rows) for (const id of group.questionIds) {
    const answer = row.answers[id];
    if (answer === null || answer === undefined) continue;
    const target = group.mappings[id]?.[answer];
    if (target === undefined || target < 0 || target >= counts.length) continue;
    counts[target]++; values.push(group.scores[target]); respondents.add(row.id);
  }
  const n = values.length;
  const mean = n ? values.reduce((a,b) => a+b, 0) / n : null;
  const variance = n > 1 ? values.reduce((sum,v) => sum + (v - mean!) ** 2, 0) / (n - 1) : null;
  const sd = variance === null ? null : Math.sqrt(variance);
  const se = sd === null ? null : sd / Math.sqrt(n);
  return {n, respondents:respondents.size, counts, mean, variance, sd, se,
    ci: mean !== null && se !== null ? [mean - 1.96 * se, mean + 1.96 * se] : null};
}
export function demoQuestionStack(): QuestionStack {
  const questions = STACK_DEMO_QUESTIONS.slice(0, 2);
  return {id:'question-demo',name:'Support satisfaction',surveyId:STACK_DEMO_SURVEY_ID,surveyName:'Customer experience — Question Stack demo',createdOn:'2026-09-30',groups:[{
    id:'support',name:'Support satisfaction',questionIds:questions.map(q=>q.id),labels:[...scale],scores:[1,2,3,4,5],mappings:Object.fromEntries(questions.map(q=>[q.id,autoMapAnswers(q.options!,scale)])),
  }]};
}
