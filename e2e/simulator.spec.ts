import { test, expect } from '@playwright/test';
test('selecting an ordinary mod changes stats and reset restores baseline', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Synthetic catalog · Demonstration data')).toBeVisible();
  const damage = page.getByRole('row', { name: /Damage per shot/ });
  const capacity = page.getByRole('row', { name: /Magazine capacity/ });
  await expect(damage).toContainText('100');
  await page.getByLabel('Ordinary mod').selectOption('demo-upgrade');
  await expect(damage).toContainText('120');
  await expect(damage).toContainText('+20');
  await expect(capacity).toContainText('-5');
  await expect(page.getByText(/Training Upgrade · Damage per shot/)).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.getByLabel('Ordinary mod')).toHaveValue('');
  await expect(damage).not.toContainText('120');
  await expect(capacity).toContainText('20');
  await expect(page.getByText('Standard baseline. No modifiers applied.')).toBeVisible();
});
