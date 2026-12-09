import { fetchBundle } from './vault.js';

export const EIGHT_GATES_DATA = { items: {}, heroes: [] };

export async function initEightGates() {
  if (EIGHT_GATES_DATA.heroes.length > 0) return EIGHT_GATES_DATA;
  const d = await fetchBundle('eight-gates');
  if (d) {
    EIGHT_GATES_DATA.items = d.items || {};
    EIGHT_GATES_DATA.heroes = d.heroes || [];
  }
  return EIGHT_GATES_DATA;
}
