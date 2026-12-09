import { serveAnimCache } from '../lib/anim.mts'
import { notFound } from '../lib/shared.mts'

// Spine skeleton animations, read from _private/anim-cache/spine_v5_*.json.gz
export default async (req: Request) => {
  const params = new URL(req.url).searchParams
  const key = params.get('key') || ''
  const base = params.get('base') || ''
  if (!key) return notFound()
  const tag = base && base !== key ? `${key}__${base}` : key
  return serveAnimCache(`spine_v5_${tag}`)
}

export const config = {
  path: '/api/anim-spine',
}
