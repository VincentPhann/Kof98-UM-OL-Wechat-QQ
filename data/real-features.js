import { fetchBundle } from './vault.js';

export const REAL_FEATURES = [];

export async function initFeatures() {
  if (REAL_FEATURES.length > 0) return REAL_FEATURES;
  const list = (await fetchBundle('features')) || [];
  REAL_FEATURES.push(...list);
  return REAL_FEATURES;
}
