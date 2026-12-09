import { readFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { projectRoot, xorBase64 } from './shared.mts'

// Same module order and transform as the local Python server (server.py).
const BOOT_MODULES = [
  'utils.js',
  'data/vault.js',
  'data/fighters.js',
  'data/strikers.js',
  'data/tags.js',
  'data/systems.js',
  'data/real-features.js',
  'data/eight-gates.js',
  'data/real-quests.js',
  'data/planners.js',
  'views/animViewer.js',
  'views/fighters.js',
  'views/strikers.js',
  'views/bonds.js',
  'views/features.js',
  'views/chests.js',
  'views/cardBook.js',
  'views/worldTree.js',
  'views/missions.js',
  'views/tags.js',
  'app.js',
]

let _bootPayload: string | null = null

function transformModule(mod: string, src: string): string {
  const modDir = posix.dirname(mod) === '.' ? '' : posix.dirname(mod)

  src = src.replace(
    /^\s*import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"];?\s*$/gm,
    (_m, namesRaw: string, spec: string) => {
      const target = posix.normalize(posix.join(modDir, spec))
      const names = namesRaw
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => p.replace(/(\w+)\s+as\s+(\w+)/, '$1: $2'))
        .join(', ')
      return `const { ${names} } = __req('${target}');`
    },
  )

  const exported: string[] = []
  src = src.replace(/^\s*export\s+(const|let|var)\s+(\w+)/gm, (_m, kw: string, name: string) => {
    exported.push(name)
    return `${kw} ${name}`
  })
  src = src.replace(/^\s*export\s+((?:async\s+)?function)\s+(\w+)/gm, (_m, kw: string, name: string) => {
    exported.push(name)
    return `${kw} ${name}`
  })
  src = src.replace(/<img(\s+)src=/g, '<img$1data-ksrc=')

  const ret = exported.length ? `return { ${exported.join(', ')} };` : 'return {};'
  return `__mods['${mod}'] = function(__req, __exports){\n${src}\n${ret}\n};`
}

export function buildBootPayload(): string {
  if (_bootPayload) return _bootPayload
  const root = projectRoot('app.js')
  const parts = [
    '(function(){',
    'const __mods = {};',
    'const __cache = {};',
    'function __req(id){ if(__cache[id]) return __cache[id]; const ex = {}; __cache[id] = ex; const res = __mods[id](__req, ex); if(res) Object.assign(ex, res); return ex; }',
  ]
  for (const mod of BOOT_MODULES) {
    const src = readFileSync(join(root, mod), 'utf8')
    parts.push(transformModule(mod, src))
  }
  parts.push("__req('app.js');")
  parts.push('})();')
  const code = Buffer.from(parts.join('\n'), 'utf8')
  _bootPayload = JSON.stringify({ p: xorBase64(code) })
  return _bootPayload
}
