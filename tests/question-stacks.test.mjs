import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import {alignMetricGroupBaseline,autoMapAnswers,compatibleStackQuestions,demoQuestionStack,effectiveStackScoring,isStackEligible,poolMetricGroup,scoreStackGroup,setAnswerMapping,stackScoringOptions,STACK_DEMO_QUESTIONS,validateMetricGroup} from '../src/data/question-stacks.ts';
const stack=demoQuestionStack();const group=stack.groups[0];const qs=STACK_DEMO_QUESTIONS;
test('single-select eligibility rejects text, multi-select, missing options and collapsed NPS buckets',()=>{
 for(const type of ['Text','Multiple Select','Rank order','Matrix Uni choice'])assert.equal(isStackEligible({...qs[0],type}),false);
 assert.equal(isStackEligible({...qs[0],options:undefined}),false);
 assert.equal(isStackEligible({...qs[0],type:'NPS',options:['Detractors','Passives','Promoters']}),false);
 assert.equal(isStackEligible({...qs[0],type:'NPS',options:Array.from({length:11},(_,i)=>String(i))}),true);
});
test('compatibility hides different option counts and resets when selection clears',()=>{
 const other={...qs[0],id:42,options:['A','B']};const list=[...qs,other];
 assert.equal(compatibleStackQuestions(list,[qs[1].id]).length,24);
 assert.equal(compatibleStackQuestions(list,[]).length,25);
});
test('mapping uses exact labels rather than positions and never guesses semantic matches',()=>{
 assert.deepEqual(autoMapAnswers(['B','A','C'],['A','B','C']),[1,0,2]);
 assert.deepEqual(autoMapAnswers([' Poor ','Good'],['Bad','Good']),[-1,1]);
 assert.deepEqual(setAnswerMapping([0,1,2],0,1),[1,-1,2]);
 assert.deepEqual(setAnswerMapping([0,-1,2],0,-1),[-1,-1,2]);
});
test('save validation enforces 2–20 unique questions, survey isolation and complete one-to-one mappings',()=>{
 assert.equal(validateMetricGroup(group,qs,stack.surveyId),null);
 for(const bad of [{...group,questionIds:[qs[0].id]},{...group,questionIds:qs.slice(0,21).map(q=>q.id)},{...group,questionIds:[qs[0].id,qs[0].id]},{...group,mappings:{...group.mappings,[qs[0].id]:[0,1,2,3,-1]}},{...group,mappings:{...group.mappings,[qs[0].id]:[0,1,2,3,3]}},{...group,scores:[1,2,3,4,NaN]}])assert.ok(validateMetricGroup(bad,qs,stack.surveyId));
 assert.ok(validateMetricGroup(group,qs,0));
 const full={...group,questionIds:qs.slice(0,20).map(q=>q.id),mappings:Object.fromEntries(qs.slice(0,20).map(q=>[q.id,[0,1,2,3,4]]))};
 assert.equal(validateMetricGroup(full,qs,stack.surveyId),null);
});
test('pooled mean uses individual answers with unequal question bases and excludes missing responses',()=>{
 const g={...group,questionIds:[1,2],labels:['Low','High'],scores:[0,10],mappings:{1:[0,1],2:[1,0]}};
 const rows=[{id:'a',answers:{1:0,2:0}},{id:'b',answers:{1:0,2:null}},{id:'c',answers:{1:0,2:null}}];
 const p=poolMetricGroup(g,rows);assert.equal(p.n,4);assert.equal(p.respondents,3);assert.equal(p.mean,2.5);assert.deepEqual(p.counts,[3,1]);assert.equal(p.variance,25);assert.equal(p.sd,5);assert.equal(p.se,2.5);assert.ok(Math.abs(p.ci[0]+2.4)<1e-12);assert.equal(p.ci[1],7.4);
});
test('empty and single-answer bases preserve undefined statistics',()=>{
 const g={...group,questionIds:[1],mappings:{1:[0,1,2,3,4]}};
 assert.equal(poolMetricGroup(g,[]).mean,null);assert.equal(poolMetricGroup(g,[]).ci,null);
 const p=poolMetricGroup(g,[{id:'a',answers:{1:0}}]);assert.equal(p.mean,1);assert.equal(p.variance,null);assert.equal(p.se,null);
});

test('changing the baseline to a retained reversed question preserves mapped results and scores',()=>{
 const before={...group,questionIds:[qs[1].id,qs[3].id],mappings:{[qs[1].id]:[4,3,2,1,0],[qs[3].id]:[0,1,2,3,4]}};
 const after=alignMetricGroupBaseline(before,qs);
 assert.deepEqual(after.labels,qs[1].options);
 assert.deepEqual(after.mappings[qs[1].id],[0,1,2,3,4]);
 assert.deepEqual(after.mappings[qs[3].id],[4,3,2,1,0]);
 assert.deepEqual(after.scores,[5,4,3,2,1]);
 const rows=[{id:'a',answers:{[qs[1].id]:0,[qs[3].id]:1}},{id:'b',answers:{[qs[1].id]:3,[qs[3].id]:4}}];
 assert.equal(poolMetricGroup(after,rows).mean,poolMetricGroup(before,rows).mean);
 assert.equal(validateMetricGroup(after,qs,stack.surveyId),null);
 assert.deepEqual(before.mappings[qs[1].id],[4,3,2,1,0]);
});

test('baseline alignment retains unmapped answers and leaves unmatched wording for explicit mapping',()=>{
 const before={...group,questionIds:[qs[0].id,qs[2].id],mappings:{[qs[0].id]:[0,1,2,3,4],[qs[2].id]:[-1,-1,-1,-1,-1]}};
 const after=alignMetricGroupBaseline(before,qs);
 assert.deepEqual(after.mappings[qs[2].id],[-1,-1,-1,-1,-1]);
 assert.ok(validateMetricGroup(after,qs,stack.surveyId));
 const edited={...group,mappings:{...group.mappings,[qs[1].id]:[4,3,2,1,-1]}};
 assert.equal(alignMetricGroupBaseline(edited,qs).mappings[qs[1].id][4],-1);
});


test('stack scoring exposes Mean only on Gauge and Scoring Trend', () => {
  for (const chart of ['gauge', 'scoring-trend']) {
    assert.deepEqual(stackScoringOptions(chart), ['nps', 'ces', 'csat', 'mean']);
    assert.equal(effectiveStackScoring(chart, 'mean'), 'mean');
  }
  for (const chart of ['scoring-donut', 'benchmark']) {
    assert.deepEqual(stackScoringOptions(chart), ['nps', 'ces', 'csat']);
    assert.equal(effectiveStackScoring(chart, 'mean'), 'nps');
  }
});

test('Mean, CES, CSAT and NPS use the pooled mapped answer distribution', () => {
  const stats = { ...poolMetricGroup(group, []), n: 200, counts: [47, 44, 32, 32, 45], mean: 2.92 };
  assert.equal(scoreStackGroup(group, stats, 'mean').value, 2.92);
  assert.deepEqual(scoreStackGroup(group, stats, 'ces'), {value: -39, negative: 123, neutral: 32, positive: 45});
  assert.equal(scoreStackGroup(group, stats, 'csat').value, 22.5);
  assert.equal(scoreStackGroup(group, stats, 'nps').value, -39);
  assert.equal(scoreStackGroup(group, poolMetricGroup(group, []), 'csat').value, null);
});


test('Survey Stack projection preserves wave mappings and stable field IDs', async () => {
  const hook = registerHooks({resolve(specifier, context, next) {
    if (specifier.startsWith('./') && !/\.[a-z]+$/i.test(specifier) && context.parentURL?.includes('/src/data/')) {
      return next(`${specifier}.ts`, context);
    }
    return next(specifier, context);
  }});
  let resolveStackSource, getQuestionsBySurvey, filterStackResponses;
  try {
    ({resolveStackSource, filterStackResponses} = await import('../src/data/question-stack-source.ts'));
    ({getQuestionsBySurvey} = await import('../src/data/mock-survey-questions.ts'));
  } finally { hook.deregister(); }
  const parent = {
    id: 4,
    sources: [{id: stack.surveyId, name: 'Wave 1'}, {id: 1, name: 'Wave 2'}],
    mappedFields: [{id: 'rating', label: 'Rating', type: 'Single Select', answers: group.labels, sources: {
      [stack.surveyId]: {questionId: qs[1].id, answers: [4, 3, 2, 1, 0]},
      1: {questionId: null, answers: []},
    }}],
  };
  const crossWave = {...stack, surveyId: parent.id, surveyStackId: parent.id};
  const source = resolveStackSource(crossWave, [parent]);
  assert.equal(source.questions[0].id, resolveStackSource(crossWave, [structuredClone(parent)]).questions[0].id);
  const field = source.questions[0];
  const rows = source.rows();
  assert.equal(new Set(rows.map(row => row.id)).size, 240);
  assert.ok(rows.filter(row => row.wave === 'Wave 2').every(row => row.answers[field.id] === null));
  const nativeCodes = getQuestionsBySurvey(stack.surveyId).find(question => question.id === qs[1].id).options;
  assert.equal(nativeCodes[4], field.options[0]);

  const matched = filterStackResponses(stack, qs, [
    {id: 'match', date: '2026-09-01', status: 'completed', answers: {[qs[0].id]: 4, [qs[1].id]: 3}},
    {id: 'other', date: '2026-09-01', status: 'completed', answers: {[qs[0].id]: 0, [qs[1].id]: 4}},
  ], {hasCriteria: true, questionId: `question-stack:${stack.id}:group:${group.id}`, value: group.labels[4], operator: 'is', responseStatus: 'all'});
  assert.deepEqual(matched.map(row => row.id), ['match']);
  assert.equal(poolMetricGroup(group, matched).n, 2);
});
