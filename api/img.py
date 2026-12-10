import os
import re
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from api._shared import BASE_DIR


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        rel = unquote((qs.get('p') or [''])[0]).lstrip('/\\')
        if '..' in rel or not rel.startswith('images/'):
            self.send_response(403)
            self.end_headers()
            return
        media_root = os.path.abspath(os.path.join(BASE_DIR, 'media'))
        cands = [rel]
        if rel.lower().endswith('.webp'):
            cands.append(re.sub(r'\.webp$', '.png', rel, flags=re.I))
        elif re.search(r'\.jpe?g$', rel, re.I):
            cands.append(re.sub(r'\.jpe?g$', '.png', rel, flags=re.I))
        elif rel.lower().endswith('.png'):
            cands.append(re.sub(r'\.png$', '.jpg', rel, flags=re.I))
        fp = None
        for c in cands:
            ca = os.path.abspath(os.path.join(media_root, c))
            if ca.startswith(media_root + os.sep) and os.path.isfile(ca):
                fp = ca
                break
        if not fp:
            self.send_response(404)
            self.end_headers()
            return
        ext = os.path.splitext(fp)[1].lower()
        ctype = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.webp': 'image/webp',
        }.get(ext, 'application/octet-stream')
        with open(fp, 'rb') as f:
            data = f.read()
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
        self.end_headers()
        self.wfile.write(data)
