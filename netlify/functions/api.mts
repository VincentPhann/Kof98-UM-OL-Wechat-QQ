import { buildBootPayload } from '../lib/boot.mts'
import { encodedJson, hasSpineKey, loadPrivateJson, notFound, plainJson } from '../lib/shared.mts'

// Netlify port of the endpoints served by the local Python server (server.py).

const BUNDLE_NAMES = new Set(['features', 'eight-gates', 'quests', 'systems', 'tags', 'strikers'])

const SLUG_ALIAS: Record<string, string> = {
  kyo: 'kyo-kusanagi', iori: 'iori-yagami', terry: 'terry-bogard',
  leona: 'leona-heidern', mai: 'mai-shiranui', chizuru: 'chizuru-kagura',
  robert: 'robert-garcia', k: 'k-dash', kula: 'kula-diamond',
  rugal: 'rugal-bernstein', geese: 'geese-howard', 'chris-viem': 'orochi-chris',
  'shermie-loi': 'orochi-shermie', 'yashiro-dat': 'orochi-yashiro',
  yashiro: 'yashiro-nanakase', daimon: 'goro-daimon', shingo: 'shingo-yabuki',
  kensou: 'sie-kensou', chin: 'chin-gentsai', kim: 'kim-kaphwan',
  chang: 'chang-koehan', choi: 'choi-bounge', jhun: 'jhun-hoon',
  andy: 'andy-bogard', joe: 'joe-higashi', kasumi: 'kasumi-todoh',
  hinako: 'hinako-shijo', xiangfei: 'li-xiangfei', eiji: 'eiji-kisaragi',
  ryo: 'ryo-sakazaki', takuma: 'takuma-sakazaki', mary: 'blue-mary',
  ryuji: 'ryuji-yamazaki', billy: 'billy-kane', ralf: 'ralf-jones',
  clark: 'clark-still', athena: 'athena-asamiya', yuri: 'yuri-sakazaki',
  benimaru: 'benimaru-nikaido', saisyu: 'saisyu-kusanagi',
  'iori-di': 'orochi-iori', 'leona-di': 'orochi-leona',
}

function pick(map: Record<string, any>, slug: string, alt: string) {
  return map[slug] || map[alt]
}

async function handleFighter(req: Request): Promise<Response> {
  let body: any = {}
  try {
    body = await req.json()
  } catch {
    body = {}
  }
  const slug = String(body?.slug ?? '').trim()
  const alt = SLUG_ALIAS[slug] || slug
  const skills = pick(loadPrivateJson('fighter-skills.json'), slug, alt) ?? null
  const extras = pick(loadPrivateJson('fighter-extras.json'), slug, alt) || {}

  return encodedJson({
    skills,
    soul5: extras.soul5 ?? null,
    skins: extras.skins ?? [],
    secretBonds: extras.secretBonds ?? null,
    soulIcon: extras.soulIcon ?? null,
    soulName: extras.soulName ?? null,
    soulDesc: extras.soulDesc ?? null,
    equipItems: extras.equipItems ?? [],
    bioLines: extras.bioLines ?? [],
    bioStats: extras.bioStats ?? {},
  })
}

function handleAnimIndex(): Response {
  const idx = loadPrivateJson<any>('anim-index.json', { by_key: {}, slug_to_key: {} })
  const skin = loadPrivateJson<any>('skin-anim-index.json', { by_slug: {} })
  const items = Object.entries<any>(idx.by_key || {})
    .map(([key, v]) => ({ key, cn: v?.cn || '' }))
    .sort((a, b) => {
      const x = a.key.toLowerCase()
      const y = b.key.toLowerCase()
      return x < y ? -1 : x > y ? 1 : 0
    })
  return plainJson({
    items,
    slug_to_key: idx.slug_to_key || {},
    skin_by_slug: skin.by_slug || {},
  })
}

function handleHeroAudio(url: URL): Response {
  const slug = url.searchParams.get('slug') || ''
  const ha = loadPrivateJson<any>('hero-audio.json', {})
  const hid = ha.slug_to_hid?.[slug] ?? null
  const items = hid ? ha.by_hid?.[hid] ?? [] : []
  const tiers = hid ? ha.tiers_by_hid?.[hid] ?? {} : {}
  return plainJson({ slug, hid, items, tiers })
}

export default async (req: Request) => {
  const url = new URL(req.url)
  const path = url.pathname.replace(/\/+$/, '')

  if (req.method === 'POST') {
    return path === '/api/fighter' ? handleFighter(req) : notFound()
  }

  switch (path) {
    case '/api/boot':
      return plainJson(buildBootPayload())

    case '/api/roster':
      return encodedJson(loadPrivateJson('fighter-roster.json'))

    case '/api/bundle': {
      const name = url.searchParams.get('name') || ''
      if (!BUNDLE_NAMES.has(name)) return notFound()
      const data = loadPrivateJson(`bundle-${name}.json`, null as any)
      return data == null ? notFound() : encodedJson(data)
    }

    case '/api/anim-index':
      return handleAnimIndex()

    case '/api/hero-audio':
      return handleHeroAudio(url)

    case '/api/sound-index':
      return plainJson(loadPrivateJson('sound-index.json', {}), 'public, max-age=86400')

    case '/api/audio-list':
      // The raw game audio folder only exists on the original developer machine.
      return plainJson({ files: [], items: [] })

    case '/api/anim': {
      // Animation caches are split across two functions to stay within the
      // function size limit; route to the right one.
      const key = url.searchParams.get('key') || ''
      if (!key) return notFound()
      const target = new URL(hasSpineKey(key) ? '/api/anim-spine' : '/api/anim-bmcx', url)
      target.search = url.search
      return new Response(null, { status: 307, headers: { Location: target.pathname + target.search } })
    }

    default:
      return notFound()
  }
}

export const config = {
  path: [
    '/api/boot',
    '/api/roster',
    '/api/bundle',
    '/api/fighter',
    '/api/anim-index',
    '/api/hero-audio',
    '/api/sound-index',
    '/api/audio-list',
    '/api/anim',
  ],
}
