import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { isSafeCacheKey, notFound, projectRoot } from './shared.mts'

/** Serve a pre-built animation cache file from _private/anim-cache. */
export function serveAnimCache(fileTag: string): Response {
  if (!isSafeCacheKey(fileTag)) return notFound()
  const fp = join(projectRoot('_private'), '_private', 'anim-cache', `${fileTag}.json.gz`)
  if (!existsSync(fp)) return notFound()
  const body = gunzipSync(readFileSync(fp))
  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
