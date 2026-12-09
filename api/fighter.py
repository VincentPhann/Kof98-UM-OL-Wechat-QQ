import json
from http.server import BaseHTTPRequestHandler
from api._shared import load_private_json, send_encoded_json

_SKILLS = load_private_json('fighter-skills.json')
_EXTRAS = load_private_json('fighter-extras.json')

SLUG_ALIAS = {
    'kyo': 'kyo-kusanagi', 'iori': 'iori-yagami', 'terry': 'terry-bogard',
    'leona': 'leona-heidern', 'mai': 'mai-shiranui', 'chizuru': 'chizuru-kagura',
    'robert': 'robert-garcia', 'k': 'k-dash', 'kula': 'kula-diamond',
    'rugal': 'rugal-bernstein', 'geese': 'geese-howard', 'chris-viem': 'orochi-chris',
    'shermie-loi': 'orochi-shermie', 'yashiro-dat': 'orochi-yashiro',
    'yashiro': 'yashiro-nanakase', 'daimon': 'goro-daimon', 'shingo': 'shingo-yabuki',
    'kensou': 'sie-kensou', 'chin': 'chin-gentsai', 'kim': 'kim-kaphwan',
    'chang': 'chang-koehan', 'choi': 'choi-bounge', 'jhun': 'jhun-hoon',
    'andy': 'andy-bogard', 'joe': 'joe-higashi', 'kasumi': 'kasumi-todoh',
    'hinako': 'hinako-shijo', 'xiangfei': 'li-xiangfei', 'eiji': 'eiji-kisaragi',
    'ryo': 'ryo-sakazaki', 'takuma': 'takuma-sakazaki', 'mary': 'blue-mary',
    'ryuji': 'ryuji-yamazaki', 'billy': 'billy-kane', 'ralf': 'ralf-jones',
    'clark': 'clark-still', 'athena': 'athena-asamiya', 'yuri': 'yuri-sakazaki',
    'benimaru': 'benimaru-nikaido', 'saisyu': 'saisyu-kusanagi',
    'iori-di': 'orochi-iori', 'leona-di': 'orochi-leona',
}


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(length) if length > 0 else b'{}'
        try:
            req = json.loads(body.decode('utf-8'))
        except Exception:
            req = {}

        slug = str(req.get('slug', '')).strip()
        alt = SLUG_ALIAS.get(slug, slug)
        skills = _SKILLS.get(slug) or _SKILLS.get(alt)
        extras = _EXTRAS.get(slug) or _EXTRAS.get(alt) or {}

        payload = {
            'skills': skills,
            'soul5': extras.get('soul5'),
            'skins': extras.get('skins', []),
            'secretBonds': extras.get('secretBonds'),
            'soulIcon': extras.get('soulIcon'),
            'soulName': extras.get('soulName'),
            'soulDesc': extras.get('soulDesc'),
            'equipItems': extras.get('equipItems', []),
            'bioLines': extras.get('bioLines', []),
            'bioStats': extras.get('bioStats', {}),
        }
        send_encoded_json(self, payload)
