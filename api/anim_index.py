import json
from http.server import BaseHTTPRequestHandler
from api._shared import load_private_json

_ANIM_IDX = load_private_json('anim-index.json')
try:
    _SKIN_IDX = load_private_json('skin-anim-index.json')
except Exception:
    _SKIN_IDX = {'by_slug': {}}

_ITEMS = sorted(
    [{'key': k, 'cn': v.get('cn', '')} for k, v in _ANIM_IDX.get('by_key', {}).items()],
    key=lambda x: x['key'].lower(),
)
_BODY = json.dumps(
    {
        'items': _ITEMS,
        'slug_to_key': _ANIM_IDX.get('slug_to_key', {}),
        'skin_by_slug': _SKIN_IDX.get('by_slug', {}),
    },
    ensure_ascii=False,
).encode('utf-8')


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'public, max-age=3600, s-maxage=3600')
        self.send_header('Content-Length', str(len(_BODY)))
        self.end_headers()
        self.wfile.write(_BODY)
