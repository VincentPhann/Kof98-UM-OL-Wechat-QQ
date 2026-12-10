import os
import re
import json
import base64
from http.server import BaseHTTPRequestHandler
from api._shared import BASE_DIR, XOR_KEY

_MODULES = [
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

_CACHED_BODY = None


def _build_bundle():
    global _CACHED_BODY
    if _CACHED_BODY is not None:
        return _CACHED_BODY
    parts = [
        '(function(){',
        'const __mods = {};',
        'const __cache = {};',
        'function __req(id){ if(__cache[id]) return __cache[id]; const ex = {}; __cache[id] = ex; const res = __mods[id](__req, ex); if(res) Object.assign(ex, res); return ex; }',
    ]
    for mod in _MODULES:
        fp = os.path.join(BASE_DIR, mod.replace('/', os.sep))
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
    _CACHED_BODY = json.dumps({'p': base64.b64encode(xored).decode('ascii')}).encode('utf-8')
    return _CACHED_BODY


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = _build_bundle()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)
