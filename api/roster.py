from http.server import BaseHTTPRequestHandler
from api._shared import load_private_json, send_encoded_json

_ROSTER = load_private_json('fighter-roster.json')


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        send_encoded_json(self, _ROSTER)
