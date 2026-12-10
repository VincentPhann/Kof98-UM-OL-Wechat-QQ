import os
from http.server import BaseHTTPRequestHandler
from api._shared import PRIVATE_DIR

_SI_PATH = os.path.join(PRIVATE_DIR, 'sound-index.json')
if os.path.isfile(_SI_PATH):
    with open(_SI_PATH, 'rb') as f:
        _BODY = f.read()
else:
    _BODY = b'{}'


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
        self.send_header('Content-Length', str(len(_BODY)))
        self.end_headers()
        self.wfile.write(_BODY)
