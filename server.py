import os
import re
import json
import gzip
import base64
import urllib.request
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from bmcx_helper import APK_BASE, get_anim_index, get_fighter_anim
from spine_helper import get_spine_index, get_spine_anim, has_spine_key

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
PRIVATE_DIR = os.path.join(ROOT_DIR, '_private')
XOR_KEY = b'kof98_cn_2026_key'

with open(os.path.join(PRIVATE_DIR, 'fighter-roster.json'), 'r', encoding='utf-8') as f:
    FIGHTER_ROSTER = json.load(f)

with open(os.path.join(PRIVATE_DIR, 'fighter-skills.json'), 'r', encoding='utf-8') as f:
    FIGHTER_SKILLS = json.load(f)

with open(os.path.join(PRIVATE_DIR, 'fighter-extras.json'), 'r', encoding='utf-8') as f:
    FIGHTER_EXTRAS = json.load(f)

SKIN_ANIM_PATH = os.path.join(PRIVATE_DIR, 'skin-anim-index.json')
SKIN_ANIM_INDEX = {'by_slug': {}}
if os.path.isfile(SKIN_ANIM_PATH):
    with open(SKIN_ANIM_PATH, 'r', encoding='utf-8') as f:
        SKIN_ANIM_INDEX = json.load(f)

BUNDLES = {}
for bname in ('features', 'eight-gates', 'quests', 'systems', 'tags', 'strikers'):
    bpath = os.path.join(PRIVATE_DIR, f'bundle-{bname}.json')
    if os.path.exists(bpath):
        with open(bpath, 'r', encoding='utf-8') as bf:
            BUNDLES[bname] = json.load(bf)

SLUG_ALIAS = {
    'kyo': 'kyo-kusanagi', 'iori': 'iori-yagami', 'terry': 'terry-bogard',
    'leona': 'leona-heidern', 'mai': 'mai-shiranui', 'chizuru': 'chizuru-kagura',
    'robert': 'robert-garcia', 'k': 'k-dash', 'kula': 'kula-diamond',
    'rugal': 'rugal-bernstein', 'geese': 'geese-howard', 'chris-viem': 'orochi-chris',
    'shermie-loi': 'orochi-shermie', 'yashiro-dat': 'orochi-yashiro',
    'yashiro': 'yashiro-nanakase', 'daimon': 'goro-daimon', 'shingo': 'shingo-yabuki',
    'kensou': 'sie-kensou', 'chin': 'chin-gentsai', 'kim': 'kim-kaphwan',
    'chang': 'chang-koehan', 'choi': 'choi-bounge', 'jhun': 'jhun-hoon',
    'andy': 'andy-bogard', 'joe': 'joe-higashi', 'kasumi': 'kasumi-todoh',
    'hinako': 'hinako-shijo', 'xiangfei': 'li-xiangfei', 'eiji': 'eiji-kisaragi',
    'ryo': 'ryo-sakazaki', 'takuma': 'takuma-sakazaki', 'mary': 'blue-mary',
    'ryuji': 'ryuji-yamazaki', 'billy': 'billy-kane', 'ralf': 'ralf-jones',
    'clark': 'clark-still', 'athena': 'athena-asamiya', 'yuri': 'yuri-sakazaki',
    'benimaru': 'benimaru-nikaido', 'saisyu': 'saisyu-kusanagi',
    'iori-di': 'orochi-iori', 'leona-di': 'orochi-leona',
}


def encode_payload(obj) -> str:
    raw = json.dumps(obj, ensure_ascii=False).encode('utf-8')
    xored = bytes(b ^ XOR_KEY[i % len(XOR_KEY)] for i, b in enumerate(raw))
    return base64.b64encode(xored).decode('ascii')


_BOOT_MODULES = [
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
_BOOT_CACHE = {'sig': None, 'bytes': None}


def build_client_bundle_bytes() -> bytes:
    mtimes = tuple(os.path.getmtime(os.path.join(ROOT_DIR, m.replace('/', os.sep))) for m in _BOOT_MODULES)
    if _BOOT_CACHE['sig'] == mtimes and _BOOT_CACHE['bytes'] is not None:
        return _BOOT_CACHE['bytes']

    parts = [
        '(function(){',
        'const __mods = {};',
        'const __cache = {};',
        'function __req(id){ if(__cache[id]) return __cache[id]; const ex = {}; __cache[id] = ex; const res = __mods[id](__req, ex); if(res) Object.assign(ex, res); return ex; }',
    ]
    for mod in _BOOT_MODULES:
        fp = os.path.join(ROOT_DIR, mod.replace('/', os.sep))
        with open(fp, 'r', encoding='utf-8') as f:
            src = f.read()
        mod_dir = os.path.dirname(mod)

        def repl_imp(m):
            names_raw, spec = m.group(1), m.group(2)
            target = os.path.normpath(os.path.join(mod_dir, spec)).replace('\\', '/')
            names = ', '.join(
                re.sub(r'(\w+)\s+as\s+(\w+)', r'\1: \2', p.strip())
                for p in names_raw.split(',')
                if p.strip()
            )
            return f"const {{ {names} }} = __req('{target}');"

        src = re.sub(r"^\s*import\s*\{([\s\S]*?)\}\s*from\s*['\"]([^'\"]+)['\"];?\s*$", repl_imp, src, flags=re.M)
        exported = []

        def repl_exp_var(m):
            exported.append(m.group(2))
            return f'{m.group(1)} {m.group(2)}'

        src = re.sub(r'^\s*export\s+(const|let|var)\s+(\w+)', repl_exp_var, src, flags=re.M)

        def repl_exp_fn(m):
            exported.append(m.group(2))
            return f'{m.group(1)} {m.group(2)}'

        src = re.sub(r'^\s*export\s+((?:async\s+)?function)\s+(\w+)', repl_exp_fn, src, flags=re.M)
        src = re.sub(r'<img(\s+)src=', r'<img\1data-ksrc=', src)

        ret_stmt = f"return {{ {', '.join(exported)} }};" if exported else 'return {};'
        parts.append(f"__mods['{mod}'] = function(__req, __exports){{\n{src}\n{ret_stmt}\n}};")

    parts.append("__req('app.js');")
    parts.append('})();')
    code_bytes = '\n'.join(parts).encode('utf-8')
    xored = bytes(b ^ XOR_KEY[i % len(XOR_KEY)] for i, b in enumerate(code_bytes))
    payload = json.dumps({'p': base64.b64encode(xored).decode('ascii')}).encode('utf-8')
    _BOOT_CACHE['sig'] = mtimes
    _BOOT_CACHE['bytes'] = payload
    return payload


def resolve_local_asset(req_path: str):
    if not req_path or '..' in req_path or '\\' in req_path:
        return None
    if req_path.startswith('/media/images/'):
        rel = req_path[len('/media/'):].lstrip('/')
        media_root = os.path.abspath(os.path.join(ROOT_DIR, 'media'))
        candidates = [rel]
        if rel.lower().endswith('.webp'):
            candidates.append(re.sub(r'\.webp$', '.png', rel, flags=re.I))
        elif re.search(r'\.jpe?g$', rel, re.I):
            candidates.append(re.sub(r'\.jpe?g$', '.png', rel, flags=re.I))
        elif rel.lower().endswith('.png'):
            candidates.append(re.sub(r'\.png$', '.jpg', rel, flags=re.I))
        for cand in candidates:
            cand_abs = os.path.abspath(os.path.join(media_root, cand))
            if cand_abs.startswith(media_root + os.sep) and os.path.isfile(cand_abs):
                return cand_abs
        return None
    if req_path.startswith('/anim-png/'):
        rel = req_path[len('/anim-png/'):].lstrip('/')
        if not rel.lower().endswith('.png'):
            return None
        dec_root = os.path.abspath(os.path.join(APK_BASE, 'decoded_png'))
        fp = os.path.abspath(os.path.join(dec_root, rel.replace('/', os.sep)))
        return fp if fp.startswith(dec_root + os.sep) and os.path.isfile(fp) else None
    if req_path.startswith('/assets/'):
        rel = req_path[len('/assets/'):].lstrip('/')
        assets_root = os.path.abspath(os.path.join(ROOT_DIR, 'assets'))
        fp = os.path.abspath(os.path.join(assets_root, rel.replace('/', os.sep)))
        return fp if fp.startswith(assets_root + os.sep) and os.path.isfile(fp) else None
    return None


class KofHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()

    def _send_bytes(self, raw_bytes: bytes, ctype: str, cache_ctrl: str = None):
        ae = self.headers.get('Accept-Encoding', '')
        if 'gzip' in ae and len(raw_bytes) > 512:
            body = gzip.compress(raw_bytes, compresslevel=5)
            self.send_response(200)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Encoding', 'gzip')
            self.send_header('Content-Length', str(len(body)))
            if cache_ctrl:
                self.send_header('Cache-Control', cache_ctrl)
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(raw_bytes)))
        if cache_ctrl:
            self.send_header('Cache-Control', cache_ctrl)
        self.end_headers()
        self.wfile.write(raw_bytes)

    def do_GET(self):
        clean_path = self.path.split('?')[0]
        if clean_path == '/api/boot':
            self._send_bytes(build_client_bundle_bytes(), 'application/json; charset=utf-8')
            return
        if clean_path == '/api/res':
            qs = self.path.split('?', 1)[1] if '?' in self.path else ''
            tok = ''
            for part in qs.split('&'):
                if part.startswith('t='):
                    tok = urllib.parse.unquote(part[2:])
                    break
            target_path = ''
            if tok:
                try:
                    pad = '=' * (-len(tok) % 4)
                    target_path = base64.urlsafe_b64decode(tok + pad).decode('utf-8')
                except Exception:
                    target_path = ''
            fp = resolve_local_asset(target_path)
            if not fp:
                self.send_error(404, 'Not Found')
                return
            ext = os.path.splitext(fp)[1].lower()
            ctype = {
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.webp': 'image/webp',
            }.get(ext, 'application/octet-stream')
            with open(fp, 'rb') as img_f:
                data = img_f.read()
            self.send_response(200)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'public, max-age=86400')
            self.end_headers()
            self.wfile.write(data)
            return
        if clean_path == '/api/roster':
            resp_bytes = json.dumps({'p': encode_payload(FIGHTER_ROSTER)}).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path == '/api/bundle':
            qs = self.path.split('?', 1)[1] if '?' in self.path else ''
            bname = ''
            for part in qs.split('&'):
                if part.startswith('name='):
                    bname = part[5:]
            if bname not in BUNDLES:
                self.send_error(404, 'Not Found')
                return
            resp_bytes = json.dumps({'p': encode_payload(BUNDLES[bname])}).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path == '/api/audio-list':
            mp3_dir = os.path.join(APK_BASE, 'audio_mp3')
            items = []
            if os.path.isdir(mp3_dir):
                for f in sorted(os.listdir(mp3_dir)):
                    if not f.lower().endswith('.mp3'):
                        continue
                    sz = os.path.getsize(os.path.join(mp3_dir, f))
                    cat = 'sfx' if sz < 12000 else ('voice' if sz < 45000 else 'bgm')
                    items.append({'f': f, 's': sz, 'c': cat})
            resp_bytes = json.dumps({'files': [x['f'] for x in items], 'items': items}, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path == '/api/hero-audio':
            qs = self.path.split('?', 1)[1] if '?' in self.path else ''
            slug = ''
            for part in qs.split('&'):
                if part.startswith('slug='):
                    slug = urllib.request.unquote(part[5:])
            ha_path = os.path.join(PRIVATE_DIR, 'hero-audio.json')
            hid, items, tiers = None, [], {}
            if os.path.isfile(ha_path):
                with open(ha_path, 'r', encoding='utf-8') as f:
                    ha = json.load(f)
                hid = ha.get('slug_to_hid', {}).get(slug)
                if hid:
                    items = ha.get('by_hid', {}).get(hid, [])
                    tiers = ha.get('tiers_by_hid', {}).get(hid, {})
            resp_bytes = json.dumps({'slug': slug, 'hid': hid, 'items': items, 'tiers': tiers}, ensure_ascii=False).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path == '/api/sound-index':
            si_path = os.path.join(PRIVATE_DIR, 'sound-index.json')
            if os.path.isfile(si_path):
                with open(si_path, 'rb') as f:
                    resp_bytes = f.read()
            else:
                resp_bytes = b'{}'
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.send_header('Cache-Control', 'public, max-age=86400')
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path.startswith('/audio-mp3/'):
            fname = clean_path[len('/audio-mp3/'):].lstrip('/')
            if '..' in fname or '\\' in fname or not fname.lower().endswith('.mp3'):
                self.send_error(403, 'Forbidden')
                return
            if '/' in fname:
                fp = os.path.join(APK_BASE, 'assets', 'release', fname.replace('/', os.sep))
            else:
                fp = os.path.join(APK_BASE, 'audio_mp3', fname)
            if not os.path.isfile(fp):
                self.send_error(404, 'Not Found')
                return
            with open(fp, 'rb') as fh:
                data = fh.read()
            self.send_response(200)
            self.send_header('Content-Type', 'audio/mpeg')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'public, max-age=86400')
            self.end_headers()
            self.wfile.write(data)
            return
        if clean_path == '/api/anim-index':
            idx = get_anim_index()
            items = sorted(
                [{'key': k, 'cn': v.get('cn', '')} for k, v in idx.get('by_key', {}).items()],
                key=lambda x: x['key'].lower(),
            )
            resp_bytes = json.dumps(
                {
                    'items': items,
                    'slug_to_key': idx.get('slug_to_key', {}),
                    'skin_by_slug': SKIN_ANIM_INDEX.get('by_slug', {}),
                },
                ensure_ascii=False,
            ).encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(resp_bytes)))
            self.end_headers()
            self.wfile.write(resp_bytes)
            return
        if clean_path == '/api/anim':
            qs = self.path.split('?', 1)[1] if '?' in self.path else ''
            key, base_key = '', ''
            for part in qs.split('&'):
                if part.startswith('key='):
                    key = urllib.parse.unquote(part[4:])
                elif part.startswith('base='):
                    base_key = urllib.parse.unquote(part[5:])
            payload = get_spine_anim(key, base_key=base_key or None) if has_spine_key(key) else get_fighter_anim(key)
            if not payload:
                self.send_error(404, 'Not Found')
                return
            resp_bytes = json.dumps(payload, ensure_ascii=False).encode('utf-8')
            self._send_bytes(resp_bytes, 'application/json; charset=utf-8')
            return
        if (
            clean_path.startswith('/_private')
            or clean_path.startswith('/data/')
            or clean_path.startswith('/views/')
            or clean_path.startswith('/media/')
            or clean_path.startswith('/anim-png/')
            or clean_path in ('/app.js', '/utils.js', '/server.py', '/bmcx_helper.py', '/spine_helper.py')
            or clean_path.endswith('.json')
        ):
            self.send_error(403, 'Forbidden')
            return
        super().do_GET()

    def do_POST(self):
        clean_path = self.path.split('?')[0]
        if clean_path != '/api/fighter':
            self.send_error(404, 'Not Found')
            return

        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length) if length > 0 else b'{}'
        try:
            req = json.loads(body.decode('utf-8'))
        except Exception:
            req = {}

        slug = str(req.get('slug', '')).strip()
        alt = SLUG_ALIAS.get(slug, slug)
        skills = FIGHTER_SKILLS.get(slug) or FIGHTER_SKILLS.get(alt)
        extras = FIGHTER_EXTRAS.get(slug) or FIGHTER_EXTRAS.get(alt) or {}

        payload = {
            'skills': skills,
            'soul5': extras.get('soul5'),
            'skins': extras.get('skins', []),
            'secretBonds': extras.get('secretBonds'),
            'soulIcon': extras.get('soulIcon'),
            'soulName': extras.get('soulName'),
            'soulDesc': extras.get('soulDesc'),
            'equipItems': extras.get('equipItems', []),
            'bioLines': extras.get('bioLines', []),
            'bioStats': extras.get('bioStats', {}),
        }
        resp_bytes = json.dumps({'p': encode_payload(payload)}).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(resp_bytes)))
        self.end_headers()
        self.wfile.write(resp_bytes)


if __name__ == '__main__':
    ThreadingHTTPServer.allow_reuse_address = True
    server = ThreadingHTTPServer(('127.0.0.1', 4173), KofHandler)
    print('KOF98 Server Trung running on http://localhost:4173/')
    server.serve_forever()
