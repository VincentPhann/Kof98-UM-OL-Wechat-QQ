import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote
from api._shared import load_private_json

_HA = load_private_json('hero-audio.json')


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        slug = unquote((qs.get('slug') or [''])[0])
        hid = _HA.get('slug_to_hid', {}).get(slug)
        items = _HA.get('by_hid', {}).get(hid, []) if hid else []
        tiers = _HA.get('tiers_by_hid', {}).get(hid, {}) if hid else {}
        body = json.dumps({'slug': slug, 'hid': hid, 'items': items, 'tiers': tiers}, ensure_ascii=False).encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)
