import os
import re
import base64
import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from api._shared import BASE_DIR

ASSET_CDN_BASE = os.environ.get('ASSET_CDN_BASE', '').rstrip('/')


def _resolve_local(req_path: str):
    if not req_path or '..' in req_path or '\\' in req_path:
        return None
    if req_path.startswith('/media/images/'):
        rel = req_path[len('/media/'):].lstrip('/')
        media_root = os.path.abspath(os.path.join(BASE_DIR, 'media'))
        cands = [rel]
        if rel.lower().endswith('.webp'):
            cands.append(re.sub(r'\.webp$', '.png', rel, flags=re.I))
        elif re.search(r'\.jpe?g$', rel, re.I):
            cands.append(re.sub(r'\.jpe?g$', '.png', rel, flags=re.I))
        elif rel.lower().endswith('.png'):
            cands.append(re.sub(r'\.png$', '.jpg', rel, flags=re.I))
        for c in cands:
            fp = os.path.abspath(os.path.join(media_root, c))
            if fp.startswith(media_root + os.sep) and os.path.isfile(fp):
                return fp
        return None
    if req_path.startswith('/assets/'):
        rel = req_path[len('/assets/'):].lstrip('/')
        aroot = os.path.abspath(os.path.join(BASE_DIR, 'assets'))
        fp = os.path.abspath(os.path.join(aroot, rel.replace('/', os.sep)))
        return fp if fp.startswith(aroot + os.sep) and os.path.isfile(fp) else None
    if req_path.startswith('/anim-png/'):
        rel = req_path[len('/anim-png/'):].lstrip('/')
        if not rel.lower().endswith('.png'):
            return None
        aroot = os.path.abspath(os.path.join(BASE_DIR, 'anim-png'))
        fp = os.path.abspath(os.path.join(aroot, rel.replace('/', os.sep)))
        return fp if fp.startswith(aroot + os.sep) and os.path.isfile(fp) else None
    return None


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        tok = unquote((qs.get('t') or [''])[0])
        target_path = ''
        if tok:
            try:
                pad = '=' * (-len(tok) % 4)
                target_path = base64.urlsafe_b64decode(tok + pad).decode('utf-8')
            except Exception:
                target_path = ''

        fp = _resolve_local(target_path)
        if fp:
            ext = os.path.splitext(fp)[1].lower()
            ctype = {
                '.png': 'image/png',
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.webp': 'image/webp',
            }.get(ext, 'application/octet-stream')
            with open(fp, 'rb') as f:
                data = f.read()
        elif ASSET_CDN_BASE and target_path.startswith('/anim-png/'):
            try:
                req = urllib.request.Request(f'{ASSET_CDN_BASE}{target_path}', headers={'User-Agent': 'Mozilla/5.0'})
                with urllib.request.urlopen(req, timeout=10) as resp:
                    ctype = resp.headers.get('Content-Type', 'image/png')
                    data = resp.read()
            except Exception:
                self.send_response(404)
                self.end_headers()
                return
        else:
            self.send_response(404)
            self.end_headers()
            return

        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
        self.end_headers()
        self.wfile.write(data)
