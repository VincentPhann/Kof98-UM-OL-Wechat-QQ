import os
import json
import base64

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRIVATE_DIR = os.path.join(BASE_DIR, '_private')
XOR_KEY = b'kof98_cn_2026_key'


def load_private_json(filename: str):
    path = os.path.join(PRIVATE_DIR, filename)
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def encode_payload(obj) -> str:
    raw = json.dumps(obj, ensure_ascii=False).encode('utf-8')
    xored = bytes(b ^ XOR_KEY[i % len(XOR_KEY)] for i, b in enumerate(raw))
    return base64.b64encode(xored).decode('ascii')


def send_encoded_json(handler, obj, status=200):
    body = json.dumps({'p': encode_payload(obj)}).encode('utf-8')
    handler.send_response(status)
    handler.send_header('Content-Type', 'application/json; charset=utf-8')
    handler.send_header('Cache-Control', 'no-store, must-revalidate')
    handler.send_header('Content-Length', str(len(body)))
    handler.end_headers()
    handler.wfile.write(body)
