import { test, expect } from './helpers/cards-test.js';
import { expectNoAxeViolations } from './helpers/a11y.js';
import { expectNoClippedLabels } from './helpers/layout.js';
import { expectNoHorizontalScroll, expectTargetsAtLeast, setTextScale } from './helpers/page-checks.js';

const FIXTURE = './tests/e2e/fixtures/circuit-editor.html';
const SMALL = { width: 320, height: 640 };

async function openEditor(page, query = 'qubits=3&pieces=H,X,CNOT,grover') {
  await page.goto(`${FIXTURE}?${query}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.__circuit !== undefined);
}

async function tap(page, focus) {
  await page.tap(`[data-focus="${focus}"]`);
}

const STATES = {
  'empty board': async () => {},
  'H in hand': async (page) => tap(page, 'piece-H'),
  'selected gate with the strip': async (page) => {
    await tap(page, 'piece-H');
    await tap(page, 'cell-0-0');
    await tap(page, 'piece-H');
    await tap(page, 'cell-0-0');
  },
  'bundle panel open': async (page) => tap(page, 'bundle-2'),
};

for (const [name, arrange] of Object.entries(STATES)) {
  const query = name === 'bundle panel open' ? 'qubits=12&pieces=H,X,CNOT' : undefined;
  test(`at 320 px, ${name} has no horizontal scroll, small targets or clipped labels`, async ({ page }) => {
    await page.setViewportSize(SMALL);
    await openEditor(page, query);
    await arrange(page);
    await expectNoHorizontalScroll(page);
    await expectTargetsAtLeast(page, 44);
    await expectNoClippedLabels(page);
  });

  test(`at 320 px and 200 % text, ${name} keeps targets and labels inside`, async ({ page }) => {
    await page.setViewportSize(SMALL);
    await openEditor(page, query);
    await arrange(page);
    await setTextScale(page, 2);
    await expectNoHorizontalScroll(page);
    await expectTargetsAtLeast(page, 44);
    await expectNoClippedLabels(page);
  });
}

test('every cell is 48 px tall or more, and a 12-qubit board fits 320 px', async ({ page }) => {
  await page.setViewportSize(SMALL);
  await openEditor(page);
  const heights = await page.locator('.circuit-cell').evaluateAll((cells) =>
    cells.map((cell) => cell.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(48);
  await openEditor(page, 'qubits=12&pieces=H,X,CNOT');
  const right = await page.locator('.circuit-board').evaluate((table) => table.getBoundingClientRect().right);
  expect(right).toBeLessThanOrEqual(320);
});

const AXE_STATES = {
  'empty board': { query: undefined, arrange: async () => {} },
  'H in hand': { query: undefined, arrange: async (page) => tap(page, 'piece-H') },
  'selected gate with the Remove and Move strip': {
    query: undefined,
    arrange: async (page) => {
      await tap(page, 'piece-H');
      await tap(page, 'cell-0-0');
      await tap(page, 'piece-H');
      await tap(page, 'cell-0-0');
    },
  },
  'bundle panel open on 12 qubits': {
    query: 'qubits=12&pieces=H,X,CNOT',
    arrange: async (page) => tap(page, 'bundle-2'),
  },
  'researcher depth with a selected grover block': {
    query: 'qubits=3&pieces=H,X,CNOT,grover&depth=researcher',
    arrange: async (page) => {
      await tap(page, 'piece-grover');
      await tap(page, 'cell-0-0');
      await tap(page, 'piece-grover');
      await tap(page, 'cell-0-0');
    },
  },
};

for (const [name, { query, arrange }] of Object.entries(AXE_STATES)) {
  for (const colorScheme of ['light', 'dark']) {
    test(`axe wcag2aa is clean for ${name} in ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize(SMALL);
      await page.emulateMedia({ colorScheme });
      await openEditor(page, query);
      await arrange(page);
      await expectNoAxeViolations(page);
    });
  }
}

test('with reduced motion a lit cell has no animation', async ({ page }) => {
  await page.setViewportSize(SMALL);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openEditor(page);
  await tap(page, 'piece-H');
  const animation = await page.locator('.circuit-cell.is-lit').first().evaluate((cell) =>
    getComputedStyle(cell).animationName);
  expect(animation).toBe('none');
});

test('a free cell pans vertically, an occupied cell takes no scroll gesture', async ({ page }) => {
  await page.setViewportSize(SMALL);
  await openEditor(page);
  await expect(page.locator('[data-focus="cell-0-0"]')).toHaveCSS('touch-action', /pan-y/);
  await tap(page, 'piece-X');
  await tap(page, 'cell-0-0');
  await expect(page.locator('[data-focus="cell-0-0"]')).toHaveCSS('touch-action', 'none');
});

test('the released home renders with no circuit editor in it', async ({ page }) => {
  await page.setViewportSize(SMALL);
  await page.goto('./');
  await expect(page.locator('#main-action')).toBeVisible();
  await expect(page.locator('.circuit-editor, #circuit-run, #circuit-root, [data-focus^="cell-"], [data-focus^="piece-"]')).toHaveCount(0);
});
