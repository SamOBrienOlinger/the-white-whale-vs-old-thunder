import { test, expect } from '@playwright/test';

const destinations = {
  'index.html': 'Original chase',
  'campaign.html': 'Three-day chase',
  'life-literacy.html': 'Life Literacy'
};

test('main navigation fits narrow and wide screens on all four pages', async ({ page }) => {
  const nav = page.locator('nav[aria-label="Main"]');
  for (const file of [...Object.keys(destinations), 'privacy.html']) {
    await page.goto('/' + file);
    const current = nav.locator('a[aria-current="page"]');
    await expect(current).toHaveCount(file in destinations ? 1 : 0);
    if (file in destinations) await expect(current).toHaveAttribute('href', file);

    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), file).toBeLessThanOrEqual(width);
      for (const [href, label] of Object.entries(destinations)) {
        const link = nav.locator(`a[href="${href}"]`);
        await expect(link).toHaveText(label);
        await expect(link).toBeVisible();
        const box = await link.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

test('Life Literacy opens from the chase with six chapter links and local illustrations', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav[aria-label="Main"] a[href="life-literacy.html"]').click();
  await expect(page).toHaveURL(/\/life-literacy\.html$/);
  const chapters = page.locator('nav[aria-label="Chapters"] a[href^="#"]');
  await expect(chapters).toHaveCount(6);
  const hashes = await chapters.evaluateAll(links => links.map(link => link.hash));
  expect(new Set(hashes).size).toBe(6);
  for (const hash of hashes) await expect(page.locator('section' + hash)).toBeVisible();
  await chapters.last().click();
  await expect(page).toHaveURL('/life-literacy.html' + hashes.at(-1));

  const images = page.locator('img');
  expect(await images.count()).toBeGreaterThan(0);
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(img =>
      img.complete && img.naturalWidth > 0 && new URL(img.currentSrc).origin === location.origin
    )).toBe(true);
  }
});

test('the ledger recalculates all three shares when proceeds change by keyboard', async ({ page }) => {
  await page.goto('/life-literacy.html');
  const proceeds = page.locator('#proceeds');
  const shares = page.locator('#ledger tbody output');
  await expect(proceeds).toHaveValue('21000');
  await expect(proceeds).toHaveAttribute('min', '0');
  await expect(proceeds).toHaveAttribute('max', '60000');
  await expect(shares).toHaveText(['$700.00', '$300.00', '$161.54']);
  await proceeds.press('ArrowRight');
  await expect(proceeds).toHaveValue('22000');
  await expect(shares).toHaveText(['$733.33', '$314.29', '$169.23']);
  await proceeds.press('Home');
  await expect(shares).toHaveText(['$0.00', '$0.00', '$0.00']);
});

test('both coda rhythms have a visual demonstration without audio hardware', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'AudioContext', { value: undefined }));
  await page.goto('/life-literacy.html#communication');
  await expect(page.locator('#demo-note')).toContainText('Sound is unavailable');
  const examples = page.locator('.pattern');
  await expect(examples).toHaveCount(2);
  for (const example of await examples.all()) {
    await expect(example.locator('.beats i')).toHaveCount(5);
    await example.getByRole('button').click();
    await expect(example.locator('.beats i').first()).toHaveClass('active');
  }
  await expect(page.locator('.beats .active')).toHaveCount(0);
  await page.locator('#communication details summary').click();
  await expect(page.locator('#communication details a').last()).toBeVisible();
  await page.locator('#communication .return').click();
  await expect(page).toHaveURL('/life-literacy.html#contents');
});
