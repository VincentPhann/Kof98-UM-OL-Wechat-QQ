import { fetchBundle } from './vault.js';

export const CHEST_GROUPS = [];
export const CHESTS = [];
export const CHEST_BY_ID = {};

export async function initSystems() {
  if (CHESTS.length > 0) return CHESTS;
  const data = (await fetchBundle('systems')) || {};
  CHEST_GROUPS.push(...(data.chestGroups || []));
  CHESTS.push(...(data.chests || []));
  for (const c of CHESTS) {
    CHEST_BY_ID[c.id] = c;
  }
  return CHESTS;
}
