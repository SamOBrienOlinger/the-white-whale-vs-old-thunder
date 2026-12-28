import { test, expect } from '@playwright/test';

test('landing page presents the illustration and accessible controls', async ({ page }) => {
  await page.goto('/index.html');

  await expect(page.locator('.landing-stage')).toBeVisible();
  await expect(page.locator('.landing-artwork img')).toBeVisible();
  await expect.poll(() => page.locator('.landing-artwork img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.getByRole('button', { name: 'Play as Moby Dick, the White Whale' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play as Captain Ahab, Old Thunder' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Begin the Chase/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /Begin the Chase/i })).toBeDisabled();
  await expect(page.getByRole('button', { name: /How to Play/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /About the Tale/i })).toBeVisible();
});

test('landing information panels open and close as dialogs', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /How to Play/i }).click();
  await expect(page.getByRole('dialog').filter({ hasText: /How to Play/i })).toBeVisible();
  await page.getByRole('button', { name: 'Return to the Chase' }).click();
  await expect(page.locator('#how-dialog')).not.toBeVisible();

  await page.getByRole('button', { name: /About the Tale/i }).click();
  await expect(page.getByRole('dialog').filter({ hasText: 'About the Tale' })).toBeVisible();
});

test('Moby Dick selection enables the hunt and enters a playable five-chance G7 game', async ({ page }) => {
  await page.goto('/');
  const moby = page.getByRole('button', { name: 'Play as Moby Dick, the White Whale' });
  const begin = page.getByRole('button', { name: /Begin the Chase/i });

  await moby.click();
  await expect(moby).toHaveAttribute('aria-pressed', 'true');
  await expect(begin).toBeEnabled();
  await begin.click();

  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#attempt-count')).toHaveText('5');
  await expect(page.locator('#required-hits')).toHaveText('2');
  await expect(page.locator('.coord-cell')).toHaveCount(49);
  await expect(page.locator('.coord-cell[data-coordinate="G7"]')).toHaveCount(1);
  await expect(page.locator('.coord-cell[data-coordinate="H1"]')).toHaveCount(0);
});

test('Captain Ahab selection enters the correct role', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play as Captain Ahab, Old Thunder' }).click();
  await page.getByRole('button', { name: /Begin the Chase/i }).click();

  await expect(page.locator('#briefing')).toContainText('Captain Ahab');
  await expect(page.locator('#damage-label')).toHaveText('Moby Dick’s wounds');
});

test('the sea chart displays the Pequod voyage map behind a usable grid', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play as Moby Dick, the White Whale' }).click();
  await page.getByRole('button', { name: /Begin the Chase/i }).click();

  await expect(page.getByText('The voyage of the Pequod')).toBeVisible();
  await expect(page.getByLabel('Search chart with seven rows and seven columns')).toBeVisible();
  await expect(page.locator('.coordinate-board')).toHaveCSS('background-image', /assets\/images\/pequod-voyage-map\.webp/);
  await expect(page.locator('.coord-cell[data-coordinate="A1"]')).toBeVisible();
});

test('the integrated landing screen is responsive on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const stage = page.locator('.landing-stage');
  await expect(stage).toBeVisible();
  const stageBox = await stage.boundingBox();
  expect(stageBox.width).toBeLessThanOrEqual(390);
  // Avoid a coloured seam beside the illustration in mobile WebKit.
  const print = page.locator('.landing-page-text');
  await expect(print).toBeVisible();
  await expect(print).toHaveCSS('filter', 'none');
  await expect(print).toHaveCSS('mask-image', 'none');

  // The book leaf scrolls naturally so its illustration and text stay readable.
  const artwork = await page.locator('.landing-artwork img').boundingBox();
  const panel = await page.locator('.landing-controls').boundingBox();
  expect(artwork.y + artwork.height).toBeLessThanOrEqual(panel.y);

  const controls = page.locator('.landing-control');
  await expect(controls).toHaveCount(6);
  for (const control of await controls.all()) {
    const box = await control.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }

  await page.getByRole('button', { name: /Moby Dick/ }).click();
  await page.getByRole('button', { name: /Begin the Chase/i }).click();
  await expect(page.locator('#game')).toBeVisible();
  await expect(page.locator('#landing')).toHaveAttribute('hidden', '');
  await expect(page.locator('.coord-cell')).toHaveCount(49);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
});

test('completed game can return to the landing role selector', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play as Moby Dick, the White Whale' }).click();
  await page.getByRole('button', { name: /Begin the Chase/i }).click();

  await page.locator('.coord-cell[data-coordinate="A1"]').click();
  await page.locator('.coord-cell[data-coordinate="A2"]').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Choose another side' }).click();

  await expect(page.locator('#landing')).toBeVisible();
  await expect(page.locator('#game')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Play as Moby Dick, the White Whale' })).toBeFocused();
  await expect(page.getByRole('button', { name: /Begin the Chase/i })).toBeDisabled();
});

test('Ahab loss copy consistently describes the destruction of the Pequod', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play as Captain Ahab, Old Thunder' }).click();
  await page.getByRole('button', { name: /Begin the Chase/i }).click();

  for (const coordinate of ['G7', 'G6', 'G5', 'G4', 'G3']) {
    await page.locator(`.coord-cell[data-coordinate="${coordinate}"]`).click();
  }

  await expect(page.getByRole('heading', { name: 'The Pequod is smashed' })).toBeVisible();
  await expect(page.locator('#dialog-message')).toHaveText('The Pequod is smashed into smithereens and the White Whale drags Old Thunder to the bottom of the sea.');
  await expect(page.locator('#prompt')).toContainText('breaks the ship');
});

for (const role of ['Moby Dick, the White Whale', 'Captain Ahab, Old Thunder']) {
  test(`victory illustration follows the winner and resets for ${role}`, async ({ page }) => {
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto('/');
    await page.getByRole('button', { name: `Play as ${role}` }).click();
    await page.getByRole('button', { name: /Begin the Chase/i }).click();
    const artwork = page.locator('#victory-artwork');
    for (const won of [true, false]) {
      await expect(artwork).toBeHidden();
      const coordinates = won ? ['A1', 'A2'] : ['G7', 'G6', 'G5', 'G4', 'G3'];
      for (const coordinate of coordinates) {
        await page.locator(`.coord-cell[data-coordinate="${coordinate}"]`).click();
      }
      await expect(page.locator('#result-dialog')).toBeVisible();
      const mobyWins = role.startsWith('Moby') ? won : !won;
      await expect(artwork).toBeVisible();
      await expect(artwork).toHaveAttribute('src', mobyWins ? 'assets/images/moby-victory.jpeg' : 'assets/images/ahab-victory.png');
      await expect.poll(() => artwork.evaluate(img => img.naturalWidth)).toBe(mobyWins ? 570 : 300);
      const fits = await artwork.evaluate(img => {
        const image = img.getBoundingClientRect();
        const dialog = img.closest('dialog').getBoundingClientRect();
        return image.width > 0 && image.left >= dialog.left && image.right <= dialog.right && image.height <= window.innerHeight * .46;
      });
      expect(fits).toBe(true);
      await page.getByRole('button', { name: 'Take up the chase again' }).click();
      await expect(page.locator('#result-dialog')).toBeHidden();
      await expect(artwork).toBeHidden();
    }
  });
}
