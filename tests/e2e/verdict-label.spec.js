import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations, settleAnimations } from './helpers/a11y.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';
import { uiTexts } from './helpers/journey.js';
import { expectStage } from './helpers/game.js';
import { assembleRightBench, matrixChapters, openChapter, predictFor, runNature } from './helpers/matrix.js';
import { expectStampBeforeOutcome } from './helpers/outcome.js';

async function verdictLabelInPage(page, hypothesis) {
  const lang = await page.evaluate(() => document.documentElement.lang);
  const dictionary = uiTexts(lang);
  return page.evaluate(
    async ({ lang, dictionary, hypothesis }) => {
      const { createTranslator } = await import(new URL('src/i18n/t.js', document.baseURI).href);
      const t = createTranslator({ dictionaries: { [lang]: dictionary }, lang, fallback: lang });
      return t('chapter.verdictOf', {
        params: { person: hypothesis.person, year: String(hypothesis.year) },
      });
    },
    { lang, dictionary, hypothesis },
  );
}

async function expectLabelAboveStamp(page, hypothesis) {
  const label = page.locator('.chapter-verdict-of');
  const stamp = page.locator('.chapter-stamp');
  await expect(label).toBeVisible();
  await expect(label).toHaveText(await verdictLabelInPage(page, hypothesis));
  const next = await label.evaluate((node) => node.nextElementSibling?.className ?? '');
  expect(next).toContain('chapter-stamp');
  await expect(stamp.first()).toBeVisible();
  await settleAnimations(page);
  const layout = await page.evaluate(() => {
    const nodes = [
      document.querySelector('.chapter-verdict-of'),
      document.querySelector('.chapter-stamp'),
      document.querySelector('#chapter-outcome'),
    ];
    const [label, stamp, outcome] = nodes;
    const sameParent = nodes.every((node) => node.offsetParent === label.offsetParent);
    const box = (node) => ({ top: node.offsetTop, bottom: node.offsetTop + node.offsetHeight });
    return { sameParent, label: box(label), stamp: box(stamp), outcome: box(outcome) };
  });
  expect(layout.sameParent).toBe(true);
  expect(layout.label.bottom).toBeLessThanOrEqual(layout.stamp.top + 0.5);
  expect(layout.stamp.bottom).toBeLessThanOrEqual(layout.outcome.top + 0.5);
  await expectStampBeforeOutcome(page);
}

async function ch01Verdict(page, hypothesisId, predictedId) {
  const [chapter] = matrixChapters();
  await openChapter(page, chapter);
  await page.tap('[data-depth="explorer"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap(`.chapter-card[data-hypothesis="${hypothesisId}"] button:not(.term)`);
  await expectStage(page, 'bench');
  await assembleRightBench(page, chapter);
  await page.tap('#chapter-action');
  await predictFor(page, chapter, 'explorer', predictedId);
  await expectStage(page, 'nature');
  await runNature(page);
  return chapter;
}

const CASES = [
  { name: 'Planck holds, Planck predicted', tested: 'planck', predicted: 'planck' },
  { name: 'Planck holds, Wien predicted', tested: 'planck', predicted: 'wien' },
  { name: 'Wien does not hold, Wien predicted', tested: 'wien', predicted: 'wien' },
  { name: 'Wien does not hold, Planck predicted', tested: 'wien', predicted: 'planck' },
];

for (const { name, tested, predicted } of CASES) {
  test(`verdict label before the stamp: ${name}`, async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackConsoleErrors(page);
    const chapter = await ch01Verdict(page, tested, predicted);
    const hypothesis = chapter.hypotheses.find((h) => h.id === tested);
    await expectLabelAboveStamp(page, hypothesis);
    expectNoConsoleErrors(errors);
  });
}

test('chapter 10 verdict shows the label before the stamp at its numeric depth', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackConsoleErrors(page);
  const chapter = matrixChapters().find((c) => c.id === 'ch10');
  const firstId = chapter.hypotheses[0].id;
  await openChapter(page, chapter);
  await page.tap('[data-depth="enthusiast"]');
  await page.tap('#chapter-action');
  await expectStage(page, 'hypotheses');
  await page.tap(`.chapter-card[data-hypothesis="${firstId}"] button:not(.term)`);
  await expectStage(page, 'bench');
  await assembleRightBench(page, chapter);
  await page.tap('#chapter-action');
  await page.tap('#predict-lock');
  await expectStage(page, 'nature');
  await runNature(page);
  await expectLabelAboveStamp(page, chapter.hypotheses[0]);
  expectNoConsoleErrors(errors);
});

test('the verdict label passes axe on the chapter 1 verdict', async ({ page }) => {
  test.setTimeout(120000);
  await ch01Verdict(page, 'planck', 'planck');
  await expectNoAxeViolations(page);
});
