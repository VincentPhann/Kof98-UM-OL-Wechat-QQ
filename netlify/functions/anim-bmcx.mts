import { serveAnimCache } from '../lib/anim.mts'
import { notFound } from '../lib/shared.mts'

// Frame-based (BMCX) fighter animations, read from _private/anim-cache/bmcx_v2_*.json.gz
export default async (req: Request) => {
  const key = new URL(req.url).searchParams.get('key') || ''
  if (!key) return notFound()
  return serveAnimCache(`bmcx_v2_${key}`)
}

export const config = {
  path: '/api/anim-bmcx',
}
