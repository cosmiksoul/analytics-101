"""Локальный просмотр статических сборок на одном адресе."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

SITE = Path(__file__).resolve().parents[1] / 'site'


def handler(folders):
    class Preview(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            parts = unquote(urlsplit(path).path).lstrip('/').split('/')
            folder = folders.get(parts[0])
            if folder:
                target = folder.joinpath(*parts[1:]).resolve()
                if target.is_relative_to(folder):
                    return str(target)
            return str(SITE / '.missing')

        def list_directory(self, path):
            self.send_error(404)

        def end_headers(self):
            self.send_header('Cache-Control', 'no-store')
            super().end_headers()

    return Preview


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('warpbook', nargs='?', type=Path, help='Путь к папке dist собранного Warpbook')
    parser.add_argument('--ltv', type=Path, help='Путь к папке dist калькулятора LTV')
    parser.add_argument('--port', type=int, default=8469)
    args = parser.parse_args()
    roots = {'analytics-101': SITE.resolve()}
    if args.warpbook:
        roots['warpbook'] = args.warpbook.resolve()
    if args.ltv:
        roots['retention-calculator'] = args.ltv.resolve()
        if not (SITE / 'ltv.json').is_file():
            parser.error('Пересоберите сайт с заданиями LTV')
    for root in roots.values():
        if not (root / 'index.html').is_file():
            parser.error(f'Нет сборки в {root}')
    if not (SITE / 'warpbook.json').is_file():
        parser.error('Пересоберите сайт с заданиями Warpbook')
    with ThreadingHTTPServer(('127.0.0.1', args.port), handler(roots)) as http:
        page = 'ltv' if args.ltv else 'sql' if args.warpbook else 'practice'
        print(f'http://127.0.0.1:{args.port}/analytics-101/{page}.html', flush=True)
        try:
            http.serve_forever()
        except KeyboardInterrupt:
            pass
