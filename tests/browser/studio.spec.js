import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
for (const width of [360, 390, 768, 1024, 1280, 1440, 1920]) {
  test('Forge and explorer at ' + width + 'px', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await expect(page.locator('.hero-orbit-img img')).toBeVisible();
    await expect(page.locator('.name-card')).toHaveCount(7);
    const overflow = () =>
      page
        .locator('main button, main input, main select')
        .evaluateAll((elements) =>
          elements
            .filter(
              (el) =>
                el.offsetWidth &&
                !el.closest('.universe-strip') &&
                el.getBoundingClientRect().right > innerWidth + 1,
            )
            .map((el) => el.textContent),
        );
    expect(await overflow()).toEqual([]);
    if (width <= 820) await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await page.getByRole('button', { name: 'Universes', exact: true }).click();
    await expect(page.locator('.universe-card')).toHaveCount(16);
    if (width === 1440) {
      await page.getByRole('button', { name: 'Switch to light theme' }).click();
      await expect(page.locator('.universe-art img')).toHaveCount(16);
    }
    expect(await overflow()).toEqual([]);
    await page.getByRole('button', { name: 'Use Primary' }).first().click();
    await expect(page.locator('#primary-universe-select')).toHaveValue('mythic');
    expect(errors).toEqual([]);
  });
}
test('Save, restore, search, import and download a personalized card', async ({ page }) => {
  await page.goto('/');
  let featured = page.locator('.featured-name');
  const name = await featured.innerText();
  await page.locator('.featured-card').getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Regenerate', exact: true }).click();
  const generated = await featured.innerText();
  await page.reload();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: 'Restore', exact: true }).first().click();
  await expect(featured).toHaveText(generated);
  await page
    .getByRole('navigation')
    .getByRole('button', { name: /Collections/ })
    .click();
  await page.getByLabel('New collection name').fill('Print');
  await page.getByRole('button', { name: 'Add Collection' }).click();
  await page.getByLabel('Search saved names').fill(name);
  await page.getByRole('button', { name: 'Open in Studio' }).click();
  await expect(page.locator('#card-name-input')).toHaveValue(name);
  await page.locator('#card-size-select').selectOption('banner');
  await page.getByLabel('Card typeface').selectOption('monospace');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download PNG/ }).click();
  const file = await download;
  const bytes = await fs.readFile(await file.path());
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
});
test('Settings focus, workbench and WCAG checks', async ({ page }) => {
  await page.goto('/');
  const settings = page.getByRole('button', { name: 'Open studio settings' });
  await settings.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Daylight' }).click();
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  for (const module of [
    'Name Remix',
    'Username Studio',
    'Typography Lab',
    'Identity Card',
    'Name Intelligence',
  ])
    await page.getByRole('button', { name: module, exact: true }).click();
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const report = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(
      report.violations.map((v) => ({ id: v.id, nodes: v.nodes.slice(0, 3).map((n) => n.target) })),
    ).toEqual([]);
  }
});
test('Import, filter and export a collection', async ({ page }) => {
  await page.goto('/');
  await page
    .getByRole('navigation')
    .getByRole('button', { name: /Collections/ })
    .click();
  await page.locator('input[type=file]').setInputFiles({
    name: 'studio.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        collections: [{ id: 'ink', name: 'Ink' }],
        items: [{ value: 'VelvetArc', collectionId: 'ink' }, 'VelvetArc'],
      }),
    ),
  });
  await page.getByRole('button', { name: 'Confirm Import' }).click();
  await page.getByLabel('Filter by collection').selectOption('ink');
  await expect(page.getByText('VelvetArc', { exact: true })).toBeVisible();
  for (const format of ['CSV', 'TXT', 'JSON']) {
    const finished = page.waitForEvent('download');
    await page.getByRole('button', { name: format, exact: true }).click();
    expect(await fs.readFile(await (await finished).path(), 'utf8')).toContain('VelvetArc');
  }
});
test('Custom generation, remix, discovery and clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Advanced', exact: true }).click();
  const alchemy = page.getByRole('button', { name: /Word Alchemy/ });
  if ((await alchemy.getAttribute('aria-expanded')) === 'false') await alchemy.click();
  await page.locator('#custom-words-input').fill('Mira');
  await page.locator('#alchemy-prefix').fill('Sol');
  await page.getByRole('button', { name: 'Forge 8 Names' }).click();
  const featured = page.locator('.featured-name');
  await expect(featured).toHaveText(/^Solmira/i);
  await page.locator('.featured-card').getByRole('button', { name: 'Copy', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await featured.innerText(),
  );
  await page.getByRole('button', { name: 'Name Remix', exact: true }).click();
  await page.getByRole('button', { name: 'Keep Root, Swap Partner' }).click();
  await page.getByRole('navigation').getByRole('button', { name: 'Discover' }).click();
  await page.getByRole('button', { name: 'Load Preset in Forge' }).first().click();
  await expect(featured).toBeVisible();
});
test('unavailable storage leaves generation usable and explains export recovery', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Unavailable', 'QuotaExceededError');
    };
  });
  await page.goto('/');
  await expect(page.getByText(/Browser storage is unavailable or full/)).toBeVisible();
  await page.getByRole('button', { name: 'Regenerate', exact: true }).click();
  await expect(page.locator('.name-card')).toHaveCount(7);
});
