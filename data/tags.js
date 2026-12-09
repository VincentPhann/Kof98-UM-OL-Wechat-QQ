import { fetchBundle } from './vault.js';

export const TAGS = [];
export const TAG_BY_SLUG = {};

export async function initTags() {
  if (TAGS.length > 0) return TAGS;
  const list = (await fetchBundle('tags')) || [];
  TAGS.push(...list);
  for (const t of TAGS) {
    TAG_BY_SLUG[t.slug] = t;
  }
  return TAGS;
}
