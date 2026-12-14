import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

// Waits for finite CSS animations only; infinite ones (e.g. boot-step) never end and are skipped.
export async function settleAnimations(page) {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((animation) => Number.isFinite(animation.effect.getComputedTiming().endTime))
        .map((animation) => animation.finished),
    ),
  );
}

export async function expectNoAxeViolations(page) {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const violations = results.violations.map(({ id, nodes }) => ({ id, nodes: nodes.length }));
  expect(violations).toEqual([]);
}
