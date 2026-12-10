import os
import gzip
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from api._shared import PRIVATE_DIR

CACHE_DIR = os.path.join(PRIVATE_DIR, 'anim-cache')
ASSET_CDN_BASE = os.environ.get('ASSET_CDN_BASE', '').rstrip('/')


def _cand_names(key: str, base_key: str):
    cands = []
    if base_key and base_key != key:
        cands.append(f'spine_v5_{key}__{base_key}.json.gz')
    cands.extend([f'spine_v5_{key}.json.gz', f'bmcx_v2_{key}.json.gz'])
    return cands


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        key = unquote((qs.get('key') or [''])[0])
        base_key = unquote((qs.get('base') or [''])[0])
        if not key or '..' in key or '/' in key or '\\' in key:
            self.send_response(403)
            self.end_headers()
            return

        raw = None
        cands = _cand_names(key, base_key)
        for fn in cands:
            fp = os.path.join(CACHE_DIR, fn)
            if os.path.isfile(fp):
                with gzip.open(fp, 'rb') as f:
                    raw = f.read()
                break

        if raw is None and ASSET_CDN_BASE:
            for fn in cands:
                try:
                    req = urllib.request.Request(
                        f'{ASSET_CDN_BASE}/anim-cache/{fn}',
                        headers={'User-Agent': 'Mozilla/5.0'},
                    )
                    with urllib.request.urlopen(req, timeout=10) as resp:
                        raw = gzip.decompress(resp.read())
                    break
                except Exception:
                    continue

        if raw is None:
            self.send_response(404)
            self.end_headers()
            return

        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
        self.send_header('Content-Length', str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)
