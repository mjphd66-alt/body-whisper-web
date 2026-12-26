"""Temporary, synthetic-only review. Run with Python 3.10+ and stop with Ctrl+C."""
import hashlib
import json
import re
import secrets
from collections import Counter
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'unwind' / 'voice'
FILES = {'/': ('index.html', 'text/html'), '/index.html': ('index.html', 'text/html'),
         '/window.css': ('window.css', 'text/css'), '/player.js': ('player.js', 'text/javascript'),
         '/choice.js': ('choice.js', 'text/javascript')}
CHOICES = ('20-pair', '20-free', '30-pair', '30-free')
KEY = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}')


class Lab(HTTPServer):
    def __init__(self):
        super().__init__(('127.0.0.1', 0), Handler)
        self.host = '127.0.0.1:' + str(self.server_port)
        self.batch = secrets.token_hex(12)
        self.rows = {}

    def handle_error(self, request, client_address):
        # Never print tracebacks containing client/request details.
        pass

    def tally(self):
        counts = Counter(self.rows.values())
        return {k: counts[k] for k in CHOICES}

    def change(self, key, operation):
        digest = hashlib.sha256(key.encode('ascii')).digest()
        previous = self.rows.get(digest)
        if previous is None and len(self.rows) >= 1024:
            return 503, 'full'
        if operation == 'withdraw':
            # Tombstone even an unseen key so a delayed add cannot revive it.
            self.rows[digest] = 'withdrawn'
            return 200, 'withdrawn'
        if previous and previous != operation:
            return 409, 'conflict'
        self.rows[digest] = operation
        return 200, 'counted'


def unique(pairs):
    if len(dict(pairs)) != len(pairs):
        raise ValueError
    return dict(pairs)


class Handler(BaseHTTPRequestHandler):
    timeout = 4

    def log_message(self, *args):
        pass

    def send_error(self, code, *args):
        self.respond(code, 'invalid')

    def respond(self, code, body, mime='text/plain'):
        data = body.encode('utf-8')
        self.send_response_only(code)
        self.send_header('Content-Type', mime + '; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.end_headers()
        self.close_connection = True
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get_all('Host') == [self.server.host]

    def do_GET(self):
        if not self.valid_host() or self.path not in FILES:
            return self.respond(404, 'unavailable')
        filename, mime = FILES[self.path]
        data = (ROOT / filename).read_text(encoding='utf-8')
        if filename == 'index.html':
            data = data.replace('<body>', f'<body data-lab="{self.server.batch}">')
        self.respond(200, data, mime)

    def do_POST(self):
        if (self.path != '/choice' or not self.valid_host() or
                self.headers.get_all('Origin') != ['http://' + self.server.host]):
            return self.respond(403, 'denied')
        lengths = self.headers.get_all('Content-Length', [])
        if (len(lengths) != 1 or not re.fullmatch('[1-9][0-9]{0,2}', lengths[0]) or
                int(lengths[0]) > 192 or 'Transfer-Encoding' in self.headers or
                self.headers.get_all('Content-Type') != ['application/json']):
            return self.respond(400, 'invalid')
        try:
            raw = self.rfile.read(int(lengths[0]))
            if len(raw) != int(lengths[0]):
                raise ValueError
            data = json.loads(raw.decode('ascii'), object_pairs_hook=unique)
            if (type(data) is not dict or data.keys() != {'batch', 'key', 'operation'} or
                    data['batch'] != self.server.batch or not isinstance(data['key'], str) or
                    not KEY.fullmatch(data['key']) or data['operation'] not in (*CHOICES, 'withdraw')):
                raise ValueError
        except ValueError:
            return self.respond(400, 'invalid')
        try:
            result = self.server.change(data['key'], data['operation'])
        except (MemoryError, OSError):
            result = 503, 'unavailable'
        self.respond(*result)


if __name__ == '__main__':
    with Lab() as server:
        print(f'Local synthetic rehearsal only. Open http://{server.host}/ and stop with Ctrl+C.')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Synthetic choices only', server.tally())