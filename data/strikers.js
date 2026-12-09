import { fetchBundle } from './vault.js';

export const STRIKERS = [];
export const STRIKER_BY_SLUG = {};

export async function initStrikers() {
  if (STRIKERS.length > 0) return STRIKERS;
  const list = (await fetchBundle('strikers')) || [];
  STRIKERS.push(...list);
  for (const s of STRIKERS) {
    STRIKER_BY_SLUG[s.slug] = s;
  }
  return STRIKERS;
}
