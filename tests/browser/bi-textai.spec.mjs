import { test } from '@playwright/test';
import { checkDashboardCatalog, checkDatasetCatalog, checkEditionNavigation, checkReportCatalog, checkThemeDialogs } from './bi-textai-workflows.mjs';

test.use({ baseURL: process.env.BI_QA_BASE_URL || 'http://127.0.0.1:3000' });

test('created reports keep their own identity after reloading', async ({ page }) => {
  await checkReportCatalog(page);
});

test('mapped datasets retain their variables and confirmed deletion', async ({ page }) => {
  await checkDatasetCatalog(page);
});

test('TextAI configuration dialogs open with accessible titles and save or discard correctly', async ({ page }) => {
  await checkThemeDialogs(page);
});

for (const prefix of ['', '/bi-package', '/bi-lite']) {
  const edition = prefix || 'BI Stats';
  test(`${edition} keeps TextAI and stack navigation in the selected product`, async ({ page }) => {
    await checkEditionNavigation(page, prefix);
  });
  test(`${edition} restores created and renamed BI dashboards`, async ({ page }) => {
    await checkDashboardCatalog(page, prefix);
  });
}
