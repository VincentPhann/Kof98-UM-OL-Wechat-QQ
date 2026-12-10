import os
import gzip
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from api._shared import PRIVATE_DIR

CACHE_DIR = os.path.join(PRIVATE_DIR, 'anim-cache')


def _find_anim_gz(key: str, base_key: str):
    if not key or '..' in key or '/' in key or '\\' in key:
        return None
    cands = []
    if base_key and base_key != key:
        cands.append(f'spine_v5_{key}__{base_key}.json.gz')
    cands.extend([f'spine_v5_{key}.json.gz', f'bmcx_v2_{key}.json.gz'])
    for fn in cands:
        fp = os.path.join(CACHE_DIR, fn)
        if os.path.isfile(fp):
            return fp
    return None


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        key = unquote((qs.get('key') or [''])[0])
        base_key = unquote((qs.get('base') or [''])[0])
        fp = _find_anim_gz(key, base_key)
        if not fp:
            self.send_response(404)
            self.end_headers()
            return
        with gzip.open(fp, 'rb') as f:
            raw = f.read()
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
