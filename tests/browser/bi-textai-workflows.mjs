import assert from 'node:assert/strict';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const link = (page, name) => page.getByRole('link', { name, exact: true });

async function openDialog(page, trigger, name) {
  await button(page, trigger).click();
  const dialog = page.getByRole('dialog', { name, exact: true });
  await dialog.waitFor({ state: 'visible' });
  return dialog;
}

async function dismiss(dialog) {
  await dialog.press('Escape');
  await dialog.waitFor({ state: 'detached' });
}

export async function checkThemeDialogs(page) {
  for (const [trigger, name] of [
    ['Theme configuration settings', 'Theme configuration settings'],
    ['Theme history', 'Theme history'],
    ['Recode', 'Recode'],
    ['New sub-theme', 'New sub-theme'],
    ['Rename sub-theme Customer Service Interactions', 'Edit sub-theme'],
    ['Move sub-theme Customer Service Interactions', 'Move to theme'],
    ['Delete sub-theme Customer Service Interactions', 'Delete selected items?'],
  ]) {
    await page.goto('/text-ai/26/theme-configuration');
    const dialog = await openDialog(page, trigger, name);
    await dialog.getByRole('heading', { name, exact: true }).waitFor({ state: 'visible' });
    await dismiss(dialog);
  }
  await page.goto('/text-ai/26/theme-configuration');
  await page.getByRole('checkbox', { name: /Select response:.*acceptable overall/ }).first().check();
  await dismiss(await openDialog(page, 'Add sub-theme', 'Tag responses'));
  await dismiss(await openDialog(page, 'Update sentiment', 'Update sentiment'));

  const themeName = `QA theme ${Date.now()}`;
  for (const commit of [false, true]) {
    const create = await openDialog(page, 'New theme', 'New theme');
    await create.getByRole('textbox', { name: 'Theme name' }).fill(themeName);
    await button(create, 'Create').click();
    await create.waitFor({ state: 'detached' });
    const confirmation = await openDialog(page, commit ? 'Save' : 'Cancel',
      commit ? 'Save theme changes?' : 'Discard theme changes?');
    await button(confirmation, commit ? 'Save' : 'Discard').click();
    await confirmation.waitFor({ state: 'detached' });
    await page.reload();
    await button(page, 'Theme configuration settings').waitFor({ state: 'visible' });
    await button(page, themeName).waitFor({ state: commit ? 'visible' : 'detached' });
  }
}

export async function checkEditionNavigation(page, prefix) {
  const name = 'New Hire Onboarding Survey (German)';
  await page.goto(`${prefix}/text-ai`);
  const dashboard = link(page, name);
  await dashboard.waitFor({ state: 'visible' });
  assert.equal(await dashboard.getAttribute('href'), `${prefix}/text-ai/26`);
  await dashboard.click();
  await button(page, 'Dashboard settings menu').click();
  await page.getByRole('menuitem', { name: 'Theme configuration' }).click();
  await button(page, 'Theme configuration settings').waitFor({ state: 'visible' });
  assert.equal(new URL(await page.url()).pathname, `${prefix}/text-ai/26/theme-configuration`);
  assert.equal(await link(page, `Back to ${name} dashboard`).getAttribute('href'), `${prefix}/text-ai/26`);

  for (const [stack, path] of [
    ['Customer Experience Portfolio', '/survey-stacks/1'],
    ['Support satisfaction', '/question-stacks/question-demo'],
  ]) {
    await page.goto(`${prefix}/survey-stacks`);
    const row = link(page, stack);
    await row.waitFor({ state: 'visible' });
    assert.equal(await row.getAttribute('href'), prefix + path);
    await row.click();
    await page.getByRole('heading', { name: stack, exact: true }).first().waitFor({ state: 'visible' });
    await button(page, 'Cancel').click();
    await link(page, stack).waitFor({ state: 'visible' });
    assert.equal(new URL(await page.url()).pathname, `${prefix}/survey-stacks`);
  }
}

export async function checkDashboardCatalog(page, prefix) {
  const name = `QA dashboard ${Date.now()}`;
  const listPath = prefix + '/dashboards';
  await page.goto(listPath);
  await page.getByRole('button', { name: /Create dashboard/i }).click();
  const create = page.getByRole('dialog', { name: 'Create dashboard' });
  await create.getByRole('button', { name: /^Blank dashboard/ }).click();
  await create.getByRole('textbox').fill(name);
  await button(create, 'Continue').click();
  const field = page.getByRole('textbox', { name: 'Dashboard name', exact: true });
  await field.waitFor({ state: 'visible' });
  const detailPath = new URL(await page.url()).pathname;
  await page.goto(listPath);
  await link(page, name).waitFor({ state: 'visible' });
  assert.equal(await link(page, name).getAttribute('href'), detailPath);
  await link(page, name).click();
  const renamed = name + ' renamed';
  await field.fill(renamed);
  await field.press('Tab');
  await page.goto(listPath);
  await link(page, renamed).waitFor({ state: 'visible' });
  await page.reload();
  await link(page, renamed).waitFor({ state: 'visible' });
}

export async function checkReportCatalog(page) {
  const name = `QA cross-tab ${Date.now()}`;
  await page.goto('/reports');
  await page.getByRole('button', { name: /Create report/i }).first().click();
  const create = page.getByRole('dialog', { name: 'Create report' });
  await create.getByRole('textbox', { name: /Report \d+/ }).fill(name);
  await button(create, 'Continue').click();
  await button(create, 'Demo survey 2026').click();
  await button(create, 'Create').click();
  const report = page.getByRole('textbox', { name: 'Report name', exact: true });
  await report.waitFor({ state: 'visible' });
  const path = new URL(await page.url()).pathname;
  await page.reload();
  await report.waitFor({ state: 'visible' });
  assert.equal(await report.getAttribute('value'), name);
  await page.goto('/reports');
  await button(page, name).click();
  await report.waitFor({ state: 'visible' });
  assert.equal(new URL(await page.url()).pathname, path);
  assert.equal(await report.getAttribute('value'), name);
}

export async function checkDatasetCatalog(page) {
  const name = `QA mapped dataset ${Date.now()}`;
  const variable = 'QA retained variable';
  await page.goto('/datasets');
  await button(page, 'New Dataset').click();
  const create = page.getByRole('dialog', { name: 'Create Datasets' });
  await create.getByRole('button', { name: /^Map to survey/ }).click();
  await button(create, 'Next').click();
  await button(create, 'Demo survey 2026').click();
  await button(create, 'Next').click();
  await create.getByRole('textbox').fill(name);
  await create.getByRole('button', { name: /^Composite/ }).click();
  await button(create, 'Create').click();
  await page.getByRole('heading', { name, exact: true }).waitFor({ state: 'visible' });
  const path = new URL(await page.url()).pathname;
  const edit = await openDialog(page, 'Create variable', 'Create variable');
  await edit.getByRole('textbox', { name: 'Variable *', exact: true }).fill(variable);
  await button(edit, 'Create').click();
  const saved = page.getByRole('cell', { name: variable, exact: true });
  await saved.waitFor({ state: 'visible' });
  await page.reload();
  await saved.waitFor({ state: 'visible' });
  await page.goto('/datasets');
  const item = link(page, name);
  await item.waitFor({ state: 'visible' });
  assert.equal(await item.getAttribute('href'), path);
  await item.press('Tab');
  await button(page, 'Delete ' + name).press('Enter');
  const confirm = page.getByRole('dialog', { name: 'Delete dataset?' });
  await button(confirm, 'Delete').click();
  await item.waitFor({ state: 'detached' });
  await page.reload();
  await button(page, 'New Dataset').waitFor({ state: 'visible' });
  assert.equal(await item.count(), 0);
}
