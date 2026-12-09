import { fetchBundle } from './vault.js';

export const REAL_QUESTS = { meta: {}, rules: [], categories: [], items: {}, weeks: [] };

export async function initQuests() {
  if (REAL_QUESTS.weeks.length > 0) return REAL_QUESTS;
  const d = await fetchBundle('quests');
  if (d) {
    Object.assign(REAL_QUESTS, d);
  }
  return REAL_QUESTS;
}
