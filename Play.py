"""Start the packaged game on localhost. Python 3.8+, no third-party modules."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import argparse
import sys
import threading
import webbrowser
from urllib.parse import unquote, urlsplit

BASE = Path(__file__).resolve().parent
SINGLE = BASE / 'Drowned-Vespers.html'
ROOT = BASE / 'game'
# The portable archive has a single self-contained HTML instead of game/.
# Keep working files and private save exports outside the served paths.
PORTABLE = SINGLE.is_file() and not (ROOT / 'index.html').is_file()
MIME = {'.js': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.png': 'image/png',
        '.webp': 'image/webp', '.woff': 'font/woff', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
        '.txt': 'text/plain; charset=utf-8'}


class GameFile(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        name = unquote(urlsplit(path).path)
        if name == '/':
            name = '/index.html'
        if PORTABLE:
            if name == '/index.html':
                return str(SINGLE)
            # The GitHub download splits the embedded assets into adjacent
            # script files. No other user or game files are served.
            if name.startswith('/Data/'):
                chunk = name[6:]
                if chunk.endswith('.js') and chunk[:-3].isascii() and chunk[:-3].isalnum():
                    script = BASE / 'Data' / chunk
                    if script.is_file() and script.resolve().parent == BASE / 'Data':
                        return str(script)
            return str(BASE / '__not_found__')
        target = (ROOT / name.lstrip('/')).resolve()
        try:
            local = target.relative_to(ROOT).as_posix()
        except ValueError:
            return str(ROOT / '__not_found__')
        if ((local == 'index.html' or local.startswith('assets/'))
                and target.suffix in MIME and target.is_file()):
            return str(target)
        return str(ROOT / '__not_found__')

    def list_directory(self, path):
        self.send_error(404)
        return None

    def guess_type(self, path):
        return MIME.get(Path(path).suffix, 'application/octet-stream')

    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cross-Origin-Resource-Policy', 'same-origin')
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description='沉钟夜曲 · Drowned Vespers')
    parser.add_argument('--port', type=int, default=32179)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    if not PORTABLE and not (ROOT / 'index.html').is_file():
        sys.exit('Missing Drowned-Vespers.html or game/index.html. Extract the full bundle first.')
    try:
        host = ThreadingHTTPServer(('127.0.0.1', args.port), GameFile)
    except OSError:
        sys.exit('Port unavailable. Close the previous window or use --port 32180.')
    with host:
        url = 'http://127.0.0.1:%s/' % host.server_port
        print('Drowned Vespers  |  %s\nKeep this window open. Press Ctrl+C to stop.' % url, flush=True)
        if not args.no_browser:
            threading.Timer(.25, webbrowser.open, args=[url]).start()
        try:
            host.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()

