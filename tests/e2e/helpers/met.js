import { seedProgress, snapshotFor } from './end-screen.js';

export const MET = {
  version: 1,
  chapter: 'ch08',
  snapshot: snapshotFor('ch08'),
  others: { ch05: { snapshot: snapshotFor('ch05') } },
};

export async function seedMet(page) {
  await seedProgress(page, MET);
}
