import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // Both modes place the five hidden squares at A1–A5 with this seed.
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
});

async function classic(page, role) {
  await page.goto('/');
  await page.locator(`[data-role="${role}"]`).click();
  await page.locator('[data-enter-hunt]').click();
}

async function campaign(page, role) {
  await page.goto('/campaign.html');
  await page.locator(`input[name="side"][value="${role}"]`).check();
  await page.locator('#start button[type="submit"]').click();
}

for (const [role, miss, hit, victory, defeat] of [
  ['moby', 'wake', 'ram', 'sink', 'dive'],
  ['ahab', 'harpoon-miss', 'harpoon-hit', 'dive', 'sink']
]) {
  const captain = role === 'ahab';
  const player = captain ? 'Captain Ahab' : 'Moby Dick';
  const missed = captain ? 'Your harpoon falls short' : 'You pass astern of the Pequod';
  const landed = captain ? 'You harpoon Moby Dick' : 'You ram the Pequod';
  test(`classic ${role} strikes preserve clues and play the winner’s scene before results`, async ({ page }) => {
    await classic(page, role);
    const stage = page.locator('.chase-stage');
    const cell = square => page.locator(`[data-coordinate="${square}"]`);
    const result = page.locator('#result-dialog');

    await expect(stage).toHaveAttribute('data-player', role);
    await expect(stage.locator('.strike-caption')).toContainText(player);
    await cell('G7').click();
    await expect(stage).toHaveAttribute('data-action', miss);
    await expect(stage.locator('.strike-caption')).toContainText(missed);
    await expect(cell('G7')).toHaveAttribute('aria-label', captain ? /harpoon falls short/ : /surge past the Pequod/);
    await expect(page.locator('#bearing-title')).toHaveText('North-West from G7');
    await cell('A1').press('Enter');
    await expect(stage).toHaveAttribute('data-action', hit);
    await expect(stage.locator('.strike-caption')).toContainText(landed);
    await expect(cell('A2')).toBeFocused();
    await expect(page.locator('#board .hit')).toHaveCount(1);
    await expect(page.locator('#board button:enabled')).toHaveCount(47);
    await expect(page.locator('#target-reveal')).toBeHidden();

    await page.keyboard.press('Enter');
    await expect(stage).toHaveAttribute('data-action', victory);
    await expect(result).toBeHidden();
    await expect(result).toBeVisible();
    await expect(result).toHaveAttribute('data-result', 'win');

    await page.locator('#play-again').click();
    await expect(stage).not.toHaveAttribute('data-action');
    for (const square of ['G7', 'G6', 'G5', 'G4', 'G3']) await cell(square).click();
    await expect(stage).toHaveAttribute('data-action', defeat);
    await expect(stage.locator('.strike-caption strong')).toHaveText(captain ? 'Moby Dick' : 'Captain Ahab');
    await expect(result).toBeHidden();
    await expect(result).toBeVisible();
    await expect(result).toHaveAttribute('data-result', 'loss');
  });

  test(`campaign ${role} saves the final scene for the overall winner`, async ({ page }) => {
    await campaign(page, role);
    const stage = page.locator('.chase-stage');
    const cell = name => page.getByRole('button', { name, exact: true });
    const result = page.locator('#result');

    for (let day = 0; day < 3; day++) {
      await expect(stage.locator('.strike-caption')).toContainText(player);
      await cell('G7').click();
      await expect(stage.locator('.strike-caption')).toContainText(missed);
      await expect(stage).toHaveAttribute('data-action', miss);
      await expect(page.locator('#status')).toContainText('north-west');
      await cell('A1').click();
      await expect(stage).toHaveAttribute('data-action', hit);
      await expect(stage.locator('.strike-caption')).toContainText(landed);
      await expect(page.locator('#log')).toContainText(captain ? 'Your harpoon strikes Moby Dick.' : 'Your ram strikes the Pequod');
      await expect(page.locator('#chart [data-hit]')).toHaveCount(1);
      await expect(page.locator('#chart [data-target]')).toHaveCount(0);

      if (day < 2) {
        await cell('A2').click();
      } else {
        // Lose the last day despite winning the campaign.
        for (const square of ['G6', 'G5', 'G4']) await cell(square).click();
        await expect(stage).toHaveAttribute('data-action', victory);
      }
      await expect(page.locator('#chart button:enabled')).toHaveCount(0);
      await expect(result).toBeHidden();
      await expect(page.locator('#chart [data-target]')).toHaveCount(0);
      await expect(result).toBeVisible();
      await expect(page.locator('#chart [data-target]')).toHaveCount(5);
      await expect(page.locator('#result-title')).toHaveText(day < 2 ? 'Chase won' : 'Chase lost');
      await page.locator('#next').click();
    }
    await expect(page.locator('#result-title')).toHaveText('Campaign won');
    await expect(page.locator('#result-copy')).toContainText('2 of 3 days won');
  });
}

test('returning to setup cancels a pending day result', async ({ page }) => {
  await page.clock.install();
  await campaign(page, 'moby');
  await page.getByRole('button', { name: 'A1', exact: true }).click();
  await page.getByRole('button', { name: 'A2', exact: true }).click();
  await expect(page.locator('#result')).toBeHidden();
  await page.locator('#restart').click();
  await page.locator('#start button[type="submit"]').click();
  await page.clock.fastForward(10_000);
  await expect(page.locator('.chase-stage')).not.toHaveAttribute('data-action');
  await expect(page.locator('#result')).toBeHidden();
  await expect(page.locator('#chart button:enabled')).toHaveCount(49);
  await expect(page.locator('#weather')).toContainText('0 days won');
});

test('each role has its own hit and miss marks, consistent across both charts', async ({ page }) => {
  // With motion reduced the permanent marks appear immediately, without spray.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const marks = new Set();
  const readMark = cell => cell.evaluate(button => {
    const mark = getComputedStyle(button, '::before');
    return mark.visibility === 'visible' && mark.content !== 'none' ? mark.backgroundImage : '';
  });
  for (const role of ['moby', 'ahab']) {
    await classic(page, role);
    await page.locator('[data-coordinate="G7"]').click();
    await page.locator('[data-coordinate="A1"]').click();
    const miss = await readMark(page.locator('#board .miss'));
    const hit = await readMark(page.locator('#board .hit'));
    for (const mark of [miss, hit]) {
      expect(mark).toContain('data:image/svg+xml');
      marks.add(mark);
    }

    await campaign(page, role);
    await page.getByRole('button', { name: 'G7', exact: true }).click();
    await page.getByRole('button', { name: 'A1', exact: true }).click();
    expect(await readMark(page.locator('#chart [data-miss]'))).toBe(miss);
    expect(await readMark(page.locator('#chart [data-hit]'))).toBe(hit);
  }
  expect(marks.size).toBe(4);
});

test('reduced motion keeps chart feedback and both results without animated strikes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await classic(page, 'moby');
  await page.locator('[data-coordinate="A1"]').click();
  await expect(page.locator('.chase-stage')).not.toHaveAttribute('data-action');
  await expect(page.locator('#board .hit')).toHaveCount(1);
  await page.locator('[data-coordinate="A2"]').click();
  await expect(page.locator('#result-dialog')).toBeVisible();

  await campaign(page, 'ahab');
  await page.getByRole('button', { name: 'A1', exact: true }).click();
  await expect(page.locator('.chase-stage')).not.toHaveAttribute('data-action');
  await expect(page.locator('#chart [data-hit]')).toHaveCount(1);
  await page.getByRole('button', { name: 'A2', exact: true }).click();
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('#chart [data-target]')).toHaveCount(5);
});

test('a touch on the last column keeps the impact in view on a narrow chart', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/campaign.html');
  await page.getByRole('radio', { name: 'Legendary' }).check();
  await page.getByRole('button', { name: 'Begin campaign' }).click();
  await page.getByRole('button', { name: 'I9', exact: true }).click();
  await expect(page.getByRole('button', { name: 'I9, miss' })).toBeInViewport({ ratio: .9 });
  await expect(page.locator('.chase-window canvas')).toBeInViewport({ ratio: .85 });
});

test('a floating animation protects the chart from taps and keeps pause available', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.install();
  await classic(page, 'moby');
  await page.locator('[data-coordinate="G7"]').evaluate(cell => cell.scrollIntoView({ block: 'center' }));
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 1000)));
  await page.locator('[data-coordinate="G7"]').click();
  const view = page.locator('.chase-view.floating');
  await expect(view).toBeInViewport({ ratio: .95 });
  await view.click();
  await expect(page.locator('#attempt-count')).toHaveText('4');
  await view.getByRole('button', { name: 'Pause sea animations' }).click();
  await expect(page.locator('.chase-stage')).not.toHaveAttribute('data-action');
  await expect(page.locator('#attempt-count')).toHaveText('4');
  await expect(page.getByRole('button', { name: 'Play sea animations' })).toBeVisible();
});

test('time spent away from the tab does not skip the closing scene', async ({ page }) => {
  await page.clock.install();
  await classic(page, 'ahab');
  await page.locator('[data-coordinate="A1"]').click();
  await page.locator('[data-coordinate="A2"]').click();
  const stage = page.locator('.chase-stage');
  await expect(stage).toHaveAttribute('data-action', 'dive');

  // Browsers disagree on whether a background tab counts as hidden in headless mode.
  const visibility = hidden => page.evaluate(hidden => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await visibility(true);
  await page.clock.fastForward(10_000);
  await visibility(false);
  await page.clock.runFor(100);
  await expect(stage).toHaveAttribute('data-action', 'dive');
  await expect(page.locator('#result-dialog')).toBeHidden();
  await page.clock.fastForward(4_000);
  await expect(page.locator('#result-dialog')).toBeVisible();
});

test('the six engraved plates can be played manually and stopped with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/animations.html');
  await expect(page.locator('#control')).toHaveText('Play all');
  const controls = page.locator('[data-shot]');
  await expect(controls).toHaveCount(6);
  await expect(page.locator('[data-role=moby]:visible')).toHaveCount(3);
  await expect(page.locator('[data-role=ahab]:visible')).toHaveCount(0);
  for (const [index, numeral] of ['I', 'II', 'III', 'IV', 'V', 'VI'].entries()) {
    if (index === 3) {
      await page.locator('input[name=role][value=ahab]').check();
      await expect(page.locator('[data-role=moby]:visible')).toHaveCount(0);
      await expect(page.locator('[data-role=ahab]:visible')).toHaveCount(3);
    }
    await controls.nth(index).click();
    await expect(page.locator('#plate')).toHaveText('Plate ' + numeral);
    await expect(page.locator('[aria-pressed=true]')).toHaveCount(1);
    await page.locator('#control').click();
    await expect(page.locator('#control')).toHaveText('Play all');
  }
  await expect(page.getByRole('link', { name: 'Classic Chase' })).toHaveAttribute('href', 'index.html?role=ahab');
  await expect(page.getByRole('link', { name: 'Three-Day Campaign' })).toHaveAttribute('href', 'campaign.html?role=ahab');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('switching sides stops the previous sequence and carries the chosen role into both games', async ({ page }) => {
  await page.goto('/animations.html?role=ahab');
  await expect(page.locator('input[name=role][value=ahab]')).toBeChecked();
  await page.locator('[data-role=ahab][data-shot=hit]').click();
  await page.locator('input[name=role][value=moby]').check();
  await expect(page.locator('[data-role=ahab][aria-pressed=true]')).toHaveCount(0);
  await expect(page.locator('#caption')).toContainText('Pequod');
  await expect(page).toHaveURL(/role=moby/);
  await page.getByRole('link', { name: 'Classic Chase' }).click();
  await expect(page.locator('.side-choice[data-role=moby]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/animations.html?role=ahab');
  await page.getByRole('link', { name: 'Three-Day Campaign' }).click();
  await expect(page.locator('input[name=side][value=ahab]')).toBeChecked();
});
