from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from api._shared import load_private_json, send_encoded_json

_ALLOWED = ('features', 'eight-gates', 'quests', 'systems', 'tags', 'strikers')
_BUNDLES = {name: load_private_json(f'bundle-{name}.json') for name in _ALLOWED}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        name = (qs.get('name') or [''])[0]
        if name not in _BUNDLES:
            self.send_response(404)
            self.end_headers()
            self.wfile.write(b'Not Found')
            return
        send_encoded_json(self, _BUNDLES[name])
