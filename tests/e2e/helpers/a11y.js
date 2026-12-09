import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

export async function expectNoAxeViolations(page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const violations = results.violations.map(({ id, nodes }) => ({ id, nodes: nodes.length }));
  expect(violations).toEqual([]);
}
