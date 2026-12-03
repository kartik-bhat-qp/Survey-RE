import assert from 'node:assert/strict';
import test from 'node:test';
import { canSwitchTextAiResponseLanguage, textAiSharedResponseValue } from '../src/data/mock-text-ai-widget-data.ts';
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

test('both dashboard headers offer translation for a visible multilingual Text Viewer', () => {
  const spanish = getTextAiLanguageDemo(24).outputLanguage;
  const bilingual = [{ value: 'bessere Kommunikation', translatedValue: 'Better communication' }];
  assert.equal(canSwitchTextAiResponseLanguage(true, spanish, []), true);
  assert.equal(canSwitchTextAiResponseLanguage(true, undefined, bilingual), true);
  assert.equal(canSwitchTextAiResponseLanguage(false, spanish, bilingual), false);
  assert.equal(canSwitchTextAiResponseLanguage(true, undefined, [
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
