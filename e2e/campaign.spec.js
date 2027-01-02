import { test, expect } from '@playwright/test';

function radio(page, name, value) {
  return page.locator(`#start input[type="radio"][name="${name}"][value="${value}"]`);
}

test('campaign is discoverable, supports keyboard and reveals all three targets', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('link', { name: 'Explore the three-day campaign' }).click();
  await expect(page.locator('#play')).toBeHidden();
  await radio(page, 'level', 'legendary').check();
  await page.locator('#start button[type="submit"]').click();
  await expect(page.locator('#setup')).toBeHidden();
  await expect(page.locator('#chart button')).toHaveCount(81);
  await page.locator('#chart button').first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#chart button').nth(1)).toBeFocused();

  for (let day = 0; day < 3; day++) {
    await expect(page.locator('.voyage li').nth(day)).toHaveAttribute('aria-current', 'step');
    await page.locator('#ability').click();
    await expect(page.locator('#ability')).toBeDisabled();
    // The grid locks as soon as the day ends, before the closing scene finishes.
    const available = page.locator('#chart button:enabled');
    for (let i = 0; i < 4; i++) {
      if (await available.count() === 0) break;
      await available.first().click();
    }
    await expect(available).toHaveCount(0);
    // A defeat can play the last attempt and the other side's reply. Each
    // needs a frame to finish, even if a slow browser missed the transition.
    // The animation tests exercise both roles at normal playback speed.
    await page.clock.fastForward(1_200);
    await page.clock.fastForward(3_500);
    await expect(page.locator('#result')).toBeVisible();
    await expect(page.locator('#chart [data-target]')).toHaveCount(5);
    await page.locator('#next').click();
  }

  await expect(page.locator('#result-copy')).toContainText('of 3 days won');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#restart').click();
  await expect(page.locator('#play')).toBeHidden();
  await expect(page.locator('#setup')).toBeVisible();
  await expect(page.locator('#records')).toContainText('legendary');
  expect(errors).toEqual([]);
});

test('both roles and all four difficulties render appropriate chart and counters', async ({ page }) => {
  await page.goto('/campaign.html');
  for (const [role, level, count, attempts, hits] of [
    ['moby', 'novice', 49, 7, 2],
    ['ahab', 'classic', 49, 5, 2],
    ['moby', 'expert', 49, 4, 3],
    ['ahab', 'legendary', 81, 4, 3]
  ]) {
    await radio(page, 'side', role).check();
    await radio(page, 'level', level).check();
    await page.locator('#start button[type="submit"]').click();
    await expect(page.locator('#chart button')).toHaveCount(count);
    await expect(page.locator('#log-title')).toHaveText(role === 'moby' ? 'Chase record' : 'Captain’s log');
    await expect(page.locator('#stats')).toHaveText(`0/${hits} strikes · ${attempts} chances left`);
    await page.locator('#ability').click();
    await expect(page.locator('#ability-note')).toContainText(role === 'moby' ? 'Echo-location' : 'Lookout');
    await page.locator('#restart').click();
  }
});

test('mobile setup supports touch targets, keyboard difficulty changes and dialogs', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/campaign.html');

  const labels = page.locator('#start label:has(input[type="radio"])');
  await expect(labels).toHaveCount(6);
  for (const label of await labels.all()) {
    await expect(label).toBeVisible();
    const box = await label.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }

  const classic = radio(page, 'level', 'classic');
  const rules = page.locator('#rules');
  await classic.check();
  const classicRules = await rules.innerText();
  await classic.press('ArrowRight');
  await expect(radio(page, 'level', 'expert')).toBeChecked();
  await expect(rules).not.toHaveText(classicRules);
  await expect(rules).toContainText('4 chances');
  await expect(rules).toContainText('3 hits');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.locator('#help').click();
  await expect(page.locator('#guide')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#guide')).toBeHidden();
  await page.locator('#show-records').click();
  await expect(page.locator('#logbook')).toBeVisible();
});
