import { readFileSync } from 'node:fs';
import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

const STEP_CHAPTERS = {
  ch01: {
    beckmann: { at: 'read' },
    'wien-necessary': { at: 'verdict', hypothesis: 'wien' },
    'same-session': { at: 'verdict', hypothesis: 'planck' },
  },
  ch02: { habicht: { at: 'read' }, gas: { at: 'read' } },
  ch03: {
    platinum: { at: 'history' },
    'young-marsden': { at: 'bench' },
    counting: { at: 'bench' },
    surprising: { at: 'verdict', hypothesis: 'thomson' },
    shell: { at: 'verdict', hypothesis: 'rutherford' },
    helium: { at: 'history' },
  },
  ch04: {
    'fifth-line': { at: 'verdict', hypothesis: 'bohr' },
  },
  ch05: {},
  ch06: {
    fluorescence: { at: 'read' },
    duane: { at: 'verdict', hypothesis: 'compton' },
    debate: { at: 'history' },
    coincidences: { at: 'history' },
  },
  ch09: {
    'dirac-protons': { at: 'read' },
    'millikan-plate': { at: 'bench' },
  },
  ch07: { accident: { at: 'read' }, oxford: { at: 'history' }, 'first-bump': { at: 'history' } },
  ch10: { newspaper: { at: 'read' }, letter: { at: 'read' }, journal: { at: 'history' }, brandeis: { at: 'history' }, hours: { at: 'bench' } },
  ch11: {
    thomson: { at: 'read' },
    'three-months': { at: 'bench' },
    'same-source': { at: 'bench' },
    'five-times': { at: 'history' },
  },
  ch08: { footnote: { at: 'verdict', hypothesis: 'dots' }, 'four-days': { at: 'history' } },
};

const readChapter = (id) =>
  JSON.parse(readFileSync(new URL(`../../../data/chapters/${id}.json`, import.meta.url), 'utf8'));

const CHAPTERS = new Map(Object.keys(STEP_CHAPTERS).map((id) => [id, readChapter(id)]));

export async function stripSteps(target) {
  for (const [id, moments] of Object.entries(STEP_CHAPTERS)) {
    await target.route(`**/data/chapters/${id}.json`, async (route) => {
      const chapter = structuredClone(CHAPTERS.get(id));
      delete chapter.steps;
      for (const anecdote of chapter.anecdotes) {
        if (!('step' in anecdote)) continue;
        delete anecdote.step;
        Object.assign(anecdote, moments[anecdote.id]);
      }
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify(chapter) });
    });
  }
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await stripSteps(page);
    await use(page);
  },
});
