"""Serve only the free text sample for a temporary on-device rehearsal."""
import argparse
import json
import secrets
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

import local_review as base

ASSETS = {
    '/': ('index.html', 'text/html'),
    '/index.html': ('index.html', 'text/html'),
    '/book.js': ('book.js', 'text/javascript'),
    '/reader.js': ('reader.js', 'text/javascript'),
    '/reader.css': ('reader.css', 'text/css'),
    '/trial.js': ('trial.js', 'text/javascript'),
    '/Reading.txt': ('Reading.txt', 'text/plain'),
    '/A4.pdf': ('A4.pdf', 'application/pdf'),
    '/Letter.pdf': ('Letter.pdf', 'application/pdf'),
}


class ReadingHandler(base.Handler):
    def do_GET(self):
        if not self.valid_host():
            return self.respond(403, 'denied')
        if self.path == '/reading-totals':
            data = dict(bins=self.server.tally(), batch=self.server.batch, practice=self.server.practice)
            return self.respond(200, json.dumps(data), 'application/json')
        if self.path not in ASSETS:
            return self.respond(404, 'unavailable')
        name, mime = ASSETS[self.path]
        try:
            file = (self.server.root / name).resolve()
            if file.parent != self.server.root:
                return self.respond(403, 'denied')
            data = file.read_bytes()
        except OSError:
            return self.respond(503, 'unavailable')
        if name == 'index.html':
            flags = f' data-lab="{self.server.batch}"'
            if self.server.practice:
                flags += ' data-practice="yes"'
            data = data.replace(b'<body>', f'<body{flags}>'.encode(), 1)
            data = data.replace(b"connect-src 'none'", b"connect-src 'self'", 1)
        if mime != 'application/pdf':
            mime += '; charset=utf-8'
        self.headers_for(200, mime, len(data))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != '/reading-choice':
            return self.respond(403, 'denied')
        self.path = '/choice'
        super().do_POST()


class ReadingLab(base.Lab):
    def __init__(self, root, practice=True):
        self.root = Path(root).resolve()
        if b'id="trial"' not in (self.root / 'index.html').read_bytes():
            raise ValueError('Select the extracted free reading sample')
        self.choices = {'read3', 'free', 'pass'}
        self.media = {}
        self.practice = practice
        self.lock = threading.Lock()
        self.rows = {}
        self.batch = secrets.token_hex(12)
        ThreadingHTTPServer.__init__(self, ('127.0.0.1', 0), ReadingHandler)
        self.host = '127.0.0.1:' + str(self.server_port)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('sample', type=Path, help='Folder containing the extracted free index.html')
    parser.add_argument('--voluntary', action='store_true', help='Start a fresh non-practice session')
    args = parser.parse_args()
    with ReadingLab(args.sample, practice=not args.voluntary) as server:
        print('Synthetic practice' if server.practice else 'Voluntary local text responses')
        print(f'Open http://{server.host}/ on this machine. Ctrl+C clears all counts.')
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass