import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const XOR_KEY = Buffer.from('kof98_cn_2026_key', 'utf8')

/**
 * Locate the project root inside the deployed function bundle. Files listed
 * under `included_files` in netlify.toml keep their repo-relative paths.
 */
let _root: string | null = null
export function projectRoot(marker: string): string {
  if (_root) return _root
  const candidates: string[] = [process.cwd()]
  try {
    let dir = dirname(fileURLToPath(import.meta.url))
    for (let i = 0; i < 6; i++) {
      candidates.push(dir)
      dir = dirname(dir)
    }
  } catch {
    // import.meta.url unavailable — rely on cwd
  }
  for (const c of candidates) {
    if (existsSync(join(c, marker))) {
      _root = c
      return c
    }
  }
  _root = process.cwd()
  return _root
}

const _jsonCache = new Map<string, unknown>()
export function loadPrivateJson<T = any>(filename: string, fallback?: T): T {
  if (_jsonCache.has(filename)) return _jsonCache.get(filename) as T
  const fp = join(projectRoot('_private'), '_private', filename)
  let value: unknown
  if (existsSync(fp)) {
    value = JSON.parse(readFileSync(fp, 'utf8'))
  } else if (fallback !== undefined) {
    value = fallback
  } else {
    throw new Error(`Missing private data file: ${filename}`)
  }
  _jsonCache.set(filename, value)
  return value as T
}

export function xorBase64(raw: Buffer): string {
  const out = Buffer.allocUnsafe(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ XOR_KEY[i % XOR_KEY.length]
  return out.toString('base64')
}

export function encodePayload(obj: unknown): string {
  return xorBase64(Buffer.from(JSON.stringify(obj), 'utf8'))
}

export function encodedJson(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify({ p: encodePayload(obj) }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, must-revalidate',
    },
  })
}

export function plainJson(body: string | unknown, cacheControl = 'no-store, must-revalidate'): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
    },
  })
}

export function notFound(): Response {
  return new Response('Not Found', { status: 404 })
}

/** Python-compatible test for whether /api/anim should use the Spine cache. */
export function hasSpineKey(key: string): boolean {
  if (!key) return false
  const idx = loadPrivateJson<Record<string, unknown>>('spine-index.json', {})
  if (key in idx) return true
  const files = loadPrivateJson<Record<string, string>>('spine-files.json', {})
  return `asset/spine/${key}.spb` in files && `asset/spine/${key}.atlas` in files
}

export function isSafeCacheKey(key: string): boolean {
  return !!key && key.length < 200 && !/[\\/\0]/.test(key) && !key.includes('..')
}
