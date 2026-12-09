// Image loader used by index.html: /api/res?t=<base64url path>.
// Decodes the token, allows only /media/images/* and /assets/*, and serves the
// static file (with the same extension fallbacks as the local Python server).

function decodeToken(tok: string): string {
  try {
    const b64 = tok.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (tok.length % 4)) % 4)
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    return new TextDecoder().decode(bytes)
  } catch {
    return ''
  }
}

function candidatesFor(path: string): string[] {
  if (!path || path.includes('..') || path.includes('\\')) return []
  if (path.startsWith('/media/images/')) {
    const list = [path]
    if (/\.webp$/i.test(path)) list.push(path.replace(/\.webp$/i, '.png'))
    else if (/\.jpe?g$/i.test(path)) list.push(path.replace(/\.jpe?g$/i, '.png'))
    else if (/\.png$/i.test(path)) list.push(path.replace(/\.png$/i, '.jpg'))
    return list
  }
  if (path.startsWith('/assets/')) return [path]
  return []
}

const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
}

export default async (req: Request) => {
  const url = new URL(req.url)
  const target = decodeToken(url.searchParams.get('t') || '')
  for (const cand of candidatesFor(target)) {
    const res = await fetch(new URL(cand, url.origin))
    if (!res.ok) continue
    const ext = cand.split('.').pop()?.toLowerCase() || ''
    return new Response(res.body, {
      status: 200,
      headers: {
        'Content-Type': TYPES[ext] || res.headers.get('Content-Type') || 'application/octet-stream',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  }
  return new Response('Not Found', { status: 404 })
}

export const config = {
  path: '/api/res',
}
