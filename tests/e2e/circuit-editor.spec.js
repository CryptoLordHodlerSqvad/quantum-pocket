import { test, expect } from './helpers/cards-test.js';
import { expectNoConsoleErrors, trackConsoleErrors } from './helpers/page-checks.js';

const FIXTURE = './tests/e2e/fixtures/circuit-editor.html';

async function openEditor(page, query) {
  await page.goto(`${FIXTURE}?${query}`);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.__circuit !== undefined);
}

async function tap(page, focus) {
  await page.tap(`[data-focus="${focus}"]`);
}

async function state(page) {
  return page.evaluate(() => window.__circuit.state());
}

async function focusedKey(page) {
  return page.evaluate(() => document.activeElement.dataset.focus ?? null);
}

test('Grover assembled with taps only at 320 px, then run serializes it', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await openEditor(page, 'qubits=3&pieces=H,X,CNOT,grover&grover=1');
  await tap(page, 'piece-X');
  await tap(page, 'cell-0-2');
  await tap(page, 'piece-H');
  await tap(page, 'cell-1-0');
  await tap(page, 'cell-1-1');
  await tap(page, 'cell-1-2');
  await tap(page, 'piece-grover');
  await tap(page, 'cell-2-0');
  const circuit = {
    qubits: 3,
    gates: [
      { piece: 'X', row: 0, cols: [2] },
      { piece: 'H', row: 1, cols: [0] },
      { piece: 'H', row: 1, cols: [1] },
      { piece: 'H', row: 1, cols: [2] },
      { piece: 'grover', row: 2, cols: [0, 1, 2], param: 1 },
    ],
  };
  expect((await state(page)).circuit).toEqual(circuit);
  await page.tap('#circuit-run');
  expect(JSON.parse(await page.evaluate(() => window.__circuitRun))).toEqual({ v: 1, ...circuit });
  await expect(page.locator('[data-focus="cell-0-0"]')).toHaveAttribute('aria-label', /Qubit 1, (step|passo) 1/);
  expectNoConsoleErrors(errors);
});

test('a CNOT takes a control, rejects a wrong cell, then closes on a target', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openEditor(page, 'qubits=3&pieces=H,X,CNOT,grover');
  await tap(page, 'piece-CNOT');
  await tap(page, 'cell-0-0');
  expect(await state(page)).toMatchObject({
    pending: { piece: 'CNOT', row: 0, control: 0 },
    hint: 'circuit.hintTarget',
  });
  await expect(page.locator('[data-focus="cell-0-0"]')).toHaveClass(/is-pending/);
  await tap(page, 'cell-1-1');
  expect(await state(page)).toMatchObject({ effect: 'invalid', pending: { piece: 'CNOT', row: 0, control: 0 } });
  await tap(page, 'cell-0-2');
  expect((await state(page)).circuit.gates).toEqual([{ piece: 'CNOT', row: 0, cols: [0, 2] }]);
  await expect(page.locator('[data-focus="cell-0-0"]')).toHaveAttribute('aria-label', /control|controllo/);
  await expect(page.locator('[data-focus="cell-0-2"]')).toHaveAttribute('aria-label', /target|bersaglio/);
  await expect(page.locator('[data-focus="cell-0-1"]')).toHaveClass(/is-wire/);
  expectNoConsoleErrors(errors);
});

test('tapping an occupied cell with a piece in hand is invalid and keeps the hand', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openEditor(page, 'qubits=3&pieces=H,X,CNOT,grover');
  await tap(page, 'piece-H');
  await tap(page, 'cell-0-0');
  await tap(page, 'cell-0-0');
  const now = await state(page);
  expect(now.effect).toBe('invalid');
  expect(now.circuit.gates).toHaveLength(1);
  expect(now.hand).toBe('H');
  expectNoConsoleErrors(errors);
});

test('select, move, remove, undo and redo a gate by taps', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openEditor(page, 'qubits=3&pieces=H,X,CNOT,grover');
  await tap(page, 'piece-H');
  await tap(page, 'cell-0-0');
  await tap(page, 'piece-H');
  await tap(page, 'cell-0-0');
  expect((await state(page)).selected).toEqual({ row: 0, col: 0 });
  await tap(page, 'move');
  await tap(page, 'cell-3-1');
  expect(await state(page)).toMatchObject({ effect: 'moved' });
  expect((await state(page)).circuit.gates).toEqual([{ piece: 'H', row: 3, cols: [1] }]);
  await tap(page, 'cell-3-1');
  await tap(page, 'remove');
  expect((await state(page)).circuit.gates).toEqual([]);
  expect(await focusedKey(page)).toBe('cell-3-1');
  await tap(page, 'undo');
  expect((await state(page)).circuit.gates).toEqual([{ piece: 'H', row: 3, cols: [1] }]);
  await tap(page, 'redo');
  expect((await state(page)).circuit.gates).toEqual([]);
  await expect(page.locator('[data-focus="redo"]')).toHaveAttribute('aria-disabled', 'true');
  expectNoConsoleErrors(errors);
});

test('every change is saved: a placed gate survives a reload, a broken save opens empty', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openEditor(page, 'qubits=3&pieces=H,X,CNOT,grover');
  await tap(page, 'piece-H');
  await tap(page, 'cell-2-1');
  await page.reload();
  await page.waitForFunction(() => window.__circuit !== undefined);
  expect((await state(page)).circuit.gates).toEqual([{ piece: 'H', row: 2, cols: [1] }]);
  await page.evaluate(() => localStorage.setItem('qp.circuit.dev', 'not json'));
  await page.reload();
  await page.waitForFunction(() => window.__circuit !== undefined);
  expect(await state(page)).toMatchObject({ circuit: { qubits: 3, gates: [] } });
  expectNoConsoleErrors(errors);
});

test('a 12-qubit board opens a bundle panel, places in it and goes back', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openEditor(page, 'qubits=12&pieces=H,X,CNOT');
  await expect(page.locator('thead tr th')).toHaveCount(5);
  await tap(page, 'bundle-2');
  expect((await state(page)).bundle).toBe(2);
  await expect(page.locator('.circuit-bundle-panel thead th')).toHaveCount(4);
  expect(await focusedKey(page)).toBe('cell-0-2');
  await tap(page, 'piece-H');
  await tap(page, 'cell-0-4');
  expect((await state(page)).circuit.gates).toEqual([{ piece: 'H', row: 0, cols: [4] }]);
  await tap(page, 'bundle-back');
  expect((await state(page)).bundle).toBeNull();
  await expect(page.locator('[data-focus="bundle-2-0"]')).toHaveAttribute('aria-label', /1 (gate|porta)/);
  expectNoConsoleErrors(errors);
});
