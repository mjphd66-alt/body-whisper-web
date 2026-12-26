"""Voluntary loopback counts. Start with --practice for synthetic testing."""
import argparse
import hashlib
import json
import re
import secrets
import threading
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE if (HERE / 'edition.js').is_file() else HERE.parent / 'unwind' / 'voice'
FILES = {'/': ('index.html', 'text/html'), '/index.html': ('index.html', 'text/html'),
         '/window.css': ('window.css', 'text/css'), '/player.js': ('player.js', 'text/javascript'),
         '/edition.js': ('edition.js', 'text/javascript'), '/choice.js': ('choice.js', 'text/javascript')}
KEY = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}')


def catalog(root):
    raw = (root / 'edition.js').read_text(encoding='utf-8')
    items = json.loads(raw.split('window.readings = ', 1)[1].strip().removesuffix(';'))
    choices, media = set(), {}
    for book in items:
        story = book['id']
        if story not in ('desk', 'quilt', 'window'):
            raise ValueError('Unknown story')
        modes = ['device', 'text']
        if 'file' in book:
            name = book['file']
            if not re.fullmatch(r'[A-Za-z0-9_-]{1,48}\.mp3', name):
                raise ValueError('Use a local MP3 filename')
            path = (root / name).resolve()
            if path.parent != root.resolve():
                raise ValueError('Invalid media path')
            media['/' + name] = path
            modes.append('fixed')
        for mode in modes:
            results = ('none',) if mode == 'text' else ('none', 'partial', 'complete')
            for result in results:
                for length in ('20', '30'):
                    for price in ('pair', 'free'):
                        choices.add('-'.join((story, mode, result, length, price)))
    return choices, media


class Lab(ThreadingHTTPServer):
    def __init__(self, root=ROOT, practice=False):
        self.root = root
        self.choices, self.media = catalog(root)
        self.practice = practice
        self.lock = threading.Lock()
        self.rows = {}
        self.batch = secrets.token_hex(12)
        super().__init__(('127.0.0.1', 0), Handler)
        self.host = '127.0.0.1:' + str(self.server_port)

    def handle_error(self, request, client_address):
        # Never print request details or client addresses.
        pass

    def tally(self):
        with self.lock:
            bins = Counter(self.rows.values())
        bins.pop('withdrawn', None)
        return dict(sorted(bins.items()))

    def change(self, key, operation):
        digest = hashlib.sha256(key.encode('ascii')).digest()
        with self.lock:
            previous = self.rows.get(digest)
            if previous is None and len(self.rows) >= 1024:
                return 503, 'full'
            if operation == 'withdraw':
                # Even a late add after a lost response cannot revive this key.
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
    timeout = 5

    def log_message(self, *args):
        pass

    def send_error(self, code, *args):
        self.respond(code, 'invalid')

    def headers_for(self, code, mime, size):
        self.send_response_only(code)
        self.send_header('Content-Type', mime)
        self.send_header('Content-Length', str(size))
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        self.send_header('X-Frame-Options', 'DENY')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Connection', 'close')
        self.close_connection = True

    def respond(self, code, body, mime='text/plain'):
        data = body.encode('utf-8')
        self.headers_for(code, mime + '; charset=utf-8', len(data))
        self.end_headers()
        self.wfile.write(data)

    def valid_host(self):
        return self.headers.get_all('Host') == [self.server.host]

    def recording(self, source):
        size = source.stat().st_size
        ranges = self.headers.get_all('Range', [])
        start, end = 0, size - 1
        if ranges:
            match = re.fullmatch(r'bytes=([0-9]{1,12})-([0-9]{0,12})', ranges[0])
            if len(ranges) != 1 or not match:
                return self.respond(416, 'invalid range')
            start = int(match[1])
            if match[2]:
                end = min(end, int(match[2]))
            if start > end:
                return self.respond(416, 'invalid range')
        with source.open('rb') as file:
            file.seek(start)
            remaining = end - start + 1
            self.headers_for(206 if ranges else 200, 'audio/mpeg', remaining)
            self.send_header('Accept-Ranges', 'bytes')
            if ranges:
                self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
            self.end_headers()
            while remaining:
                block = file.read(min(65536, remaining))
                if not block:
                    break
                self.wfile.write(block)
                remaining -= len(block)

    def do_GET(self):
        if not self.valid_host():
            return self.respond(403, 'denied')
        if self.path == '/totals':
            summary = dict(bins=self.server.tally(), batch=self.server.batch, practice=self.server.practice)
            return self.respond(200, json.dumps(summary), 'application/json')
        try:
            if self.path in self.server.media:
                return self.recording(self.server.media[self.path])
            if self.path not in FILES:
                return self.respond(404, 'unavailable')
            filename, mime = FILES[self.path]
            data = (self.server.root / filename).read_text(encoding='utf-8')
        except (OSError, UnicodeError):
            return self.respond(503, 'unavailable')
        if filename == 'index.html':
            flag = ' data-practice="yes"' if self.server.practice else ''
            data = data.replace('<body>', f'<body data-lab="{self.server.batch}"{flag}>')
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
                    not KEY.fullmatch(data['key']) or not isinstance(data['operation'], str) or
                    (data['operation'] != 'withdraw' and data['operation'] not in self.server.choices)):
                raise ValueError
        except ValueError:
            return self.respond(400, 'invalid')
        try:
            result = self.server.change(data['key'], data['operation'])
        except (MemoryError, OSError):
            result = 503, 'unavailable'
        self.respond(*result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--practice', action='store_true', help='Label all counts as synthetic')
    args = parser.parse_args()
    with Lab(practice=args.practice) as server:
        print('Synthetic practice' if args.practice else 'Voluntary local responses')
        print(f'Open http://{server.host}/ on this machine. Ctrl+C clears all counts.')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass