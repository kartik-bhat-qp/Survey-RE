import assert from 'node:assert/strict';
import test from 'node:test';
import { canSwitchTextAiResponseLanguage, getTextAiLanguageDrilldownResponses, textAiSharedResponseValue } from '../src/data/mock-text-ai-widget-data.ts';
import { textAiLanguageComparisonRows } from '../src/data/mock-text-ai-topic-segment-widget.ts';
import { DEFAULT_TEXT_AI_SHARING, textAiSharePath, textAiSharingStorageKey } from '../src/data/text-ai-sharing.ts';
import { dashboardSharingStorageKey } from '../src/data/mock-shared-urls.ts';
import { getTextAiLanguageDemo, TEXT_AI_LANGUAGE_DEMOS, textAiLanguageDemoRows, textAiLanguageDemoSummary } from '../src/data/mock-text-ai-language-demos.ts';

test('shared Text Viewer selects the stored translation or the exact original response', () => {
  const source = { id: 4, value: 'Better communication', translatedValue: 'bessere Kommunikation', tags: ['communication'] };
  assert.equal(textAiSharedResponseValue(source, false), 'bessere Kommunikation');
  assert.equal(textAiSharedResponseValue(source, true), 'Better communication');
  assert.equal(textAiSharedResponseValue({ value: 'English response' }, false), 'English response');
  assert.equal(textAiSharedResponseValue({ value: 'No translation', translatedValue: '' }, false), 'No translation');
  assert.deepEqual(source.tags, ['communication']);
});

test('TextAI previews are opt-in and use dashboard-scoped links and sharing settings', () => {
  assert.equal(DEFAULT_TEXT_AI_SHARING.enabled, false);
  assert.equal(Object.hasOwn(DEFAULT_TEXT_AI_SHARING, 'showOriginalResponses'), false);
  assert.equal(textAiSharePath(42), '/text-ai/42/shared');
  assert.notEqual(textAiSharingStorageKey(42), textAiSharingStorageKey(43));
  assert.notEqual(textAiSharingStorageKey(42), dashboardSharingStorageKey(42));
});

test('dashboard language availability is driven by configured translation and response data', () => {
  const spanish = getTextAiLanguageDemo(24).outputLanguage;
  const bilingual = [{ value: 'bessere Kommunikation', translatedValue: 'Better communication' }];
  assert.equal(canSwitchTextAiResponseLanguage(spanish, []), true);
  assert.equal(canSwitchTextAiResponseLanguage(undefined, bilingual), true);
  assert.equal(canSwitchTextAiResponseLanguage(undefined, [
    { value: 'OK' }, { value: 'OK', translatedValue: '' }, { value: 'OK', translatedValue: 'OK' },
  ]), false);
});

test('language demos pair English originals with translations in their assigned output language', () => {
  assert.deepEqual(TEXT_AI_LANGUAGE_DEMOS.map(demo => demo.outputLanguage.code), ['es', 'fr', 'de']);
  assert.deepEqual(TEXT_AI_LANGUAGE_DEMOS.map(demo => textAiLanguageDemoRows(demo)[0].value), [
    'I could pay without creating an account. I finished my purchase in under two minutes.',
    'The agent solved my problem on the first call and explained what to do next.',
    'My laptop was ready on the first day, and all the important programs were already installed.',
  ]);
  for (const demo of TEXT_AI_LANGUAGE_DEMOS) {
    assert.equal(getTextAiLanguageDemo(demo.id), demo);
    assert.ok(demo.comments.length > 1);
    const rows = textAiLanguageDemoRows(demo);
    assert.equal(rows.length, demo.comments.length);
    rows.forEach((row, index) => {
      assert.equal(textAiSharedResponseValue(row, true), demo.comments[index].original);
      assert.equal(textAiSharedResponseValue(row, false), demo.comments[index].translation);
      assert.notEqual(row.value, row.translatedValue);
    });
    assert.equal(textAiLanguageDemoSummary(demo).question, demo.question);
  }
  assert.equal(getTextAiLanguageDemo(1), undefined);
});


test('comparison counts and drill-down membership stay stable when verbatims switch language', () => {
  const demo = getTextAiLanguageDemo(24);
  const rows = textAiLanguageDemoRows(demo);
  rows[4] = { ...rows[4], translatedValue: undefined };
  const comparison = textAiLanguageComparisonRows(rows);
  const checkout = comparison.find(row => row.topic === 'Checkout convenience');
  const mobile = checkout.subtopics.find(row => row.topic === 'Mobile form');
  assert.equal(checkout.overall.count, 2);
  assert.equal(mobile.overall.count, 1);
  const context = {
    rowId: checkout.id, topicLabel: checkout.topic, parentTopicLabel: null,
    segment: 'overall', segmentLabel: 'Overall', count: checkout.overall.count,
  };
  const original = getTextAiLanguageDrilldownResponses(rows, context, true);
  const translated = getTextAiLanguageDrilldownResponses(rows, context, false);
  assert.deepEqual(original.map(item => item.text), [rows[0].value, rows[4].value]);
  assert.deepEqual(translated.map(item => item.text), [rows[0].translatedValue, rows[4].value]);
  const metadata = items => items.map(item => ({ ...item, text: '' }));
  assert.deepEqual(metadata(original), metadata(translated));

  const filtered = rows.filter(row => row.subtopic === 'Mobile form');
  const filteredTheme = textAiLanguageComparisonRows(filtered)[0];
  assert.equal(filteredTheme.overall.count, 1);
  const subthemeContext = { ...context, rowId: mobile.id, topicLabel: mobile.topic, parentTopicLabel: checkout.topic };
  assert.deepEqual(getTextAiLanguageDrilldownResponses(filtered, subthemeContext, false).map(item => item.id), ['5']);
  assert.deepEqual(textAiLanguageComparisonRows([]), []);
});
