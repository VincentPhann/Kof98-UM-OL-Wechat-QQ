import urllib.request
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        qs = parse_qs(urlparse(self.path).query)
        rel = (qs.get('p') or [''])[0].lstrip('/')
        if '..' in rel or not rel.startswith('images/'):
            self.send_response(403)
            self.end_headers()
            return
        try:
            req = urllib.request.Request(
                f'https://kof98qq.pages.dev/{rel}',
                headers={'User-Agent': 'Mozilla/5.0'},
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                ctype = resp.headers.get('Content-Type', 'image/png')
                data = resp.read()
            self.send_response(200)
            self.send_header('Content-Type', ctype)
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'public, max-age=86400, s-maxage=86400')
            self.end_headers()
            self.wfile.write(data)
        except Exception:
            self.send_response(404)
            self.end_headers()
