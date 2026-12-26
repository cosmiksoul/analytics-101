"""Собрать и проверить локальную копию курса, затем открыть HTTP-доступ на этом компьютере."""
import argparse
import errno
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
DEFAULT_PORT = 8517
STAMP = ROOT / 'dist' / '.preview.json'
INPUTS = ('build.py', 'tools', 'engine', 'pages', 'data', 'dist/materials', 'LICENSE', 'LICENSES')


def fingerprint(paths):
    """Имена, размеры и время изменения. Учитываем в том числе новые и удалённые файлы."""
    digest = hashlib.sha256()

    def add(path, stat):
        name = path.relative_to(ROOT).as_posix()
        digest.update(f'{name}\0{stat.st_size}\0{stat.st_mtime_ns}\n'.encode())

    def visit(folder):
        with os.scandir(folder) as entries:
            for entry in sorted(entries, key=lambda e: e.name):
                if entry.name in ('__pycache__', 'node_modules', '.ipynb_checkpoints'):
                    continue
                if entry.is_dir(follow_symlinks=False):
                    visit(Path(entry.path))
                elif entry.is_file():
                    add(Path(entry.path), entry.stat())

    for path in paths:
        if path.is_dir():
            visit(path)
        elif path.is_file():
            add(path, path.stat())
    return digest.hexdigest()


def sources():
    try:
        version = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=ROOT, text=True,
                                          stderr=subprocess.DEVNULL).strip()
    except (OSError, subprocess.CalledProcessError):
        version = 'local'
    files = fingerprint(ROOT / name for name in INPUTS)
    sync = os.environ.get('A101_SYNC_URL')
    key = hashlib.sha256(json.dumps([version, files, sync]).encode()).hexdigest()
    return version, key


def prepare(force=False):
    version, key = sources()
    print(f'Версия {version[:7]} · исходники {key[:8]}', flush=True)
    try:
        stamp = json.loads(STAMP.read_text('utf8'))
    except (OSError, ValueError):
        stamp = None
    if not force and isinstance(stamp, dict) and stamp.get('sources') == key and (
            (SITE / 'index.html').is_file() and stamp.get('site') == fingerprint([SITE])):
        print('Сборка актуальна. Повторная проверка не нужна.', flush=True)
        return
    if not shutil.which('node'):
        raise SystemExit('Для сборки нужен Node.js. Убедитесь, что команда node доступна в PATH.')
    # Старая метка недействительна с начала перезаписи сайта, в том числе при --force.
    STAMP.unlink(missing_ok=True)
    env = dict(os.environ, GITHUB_SHA=version, PYTHONUTF8='1', PYTHONIOENCODING='utf8')
    for args in (['build.py', '--all'], ['tools/build_site.py'], ['tools/check_site.py']):
        print('Запускаю', ' '.join(args), flush=True)
        subprocess.run([sys.executable, *args], cwd=ROOT, env=env, check=True)
    if sources()[1] != key:
        raise SystemExit('Во время сборки изменились исходники. Повторите запуск.')
    STAMP.write_text(json.dumps({'sources': key, 'site': fingerprint([SITE])}), encoding='utf8')
    print(f'Проверена версия {version[:7]} · исходники {key[:8]}', flush=True)


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(SITE), **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)


class LocalServer(ThreadingHTTPServer):
    # В Windows SO_REUSEADDR может разрешить второму серверу занять тот же адрес.
    allow_reuse_address = os.name != 'nt'


def open_server(port):
    host = '127.0.0.1'
    if port is not None:
        return LocalServer((host, port), Preview)
    try:
        return LocalServer((host, DEFAULT_PORT), Preview)
    except OSError as error:
        if error.errno != errno.EADDRINUSE and getattr(error, 'winerror', None) != 10048:
            raise
        print(f'Порт {DEFAULT_PORT} занят. Для просмотра откроется свободный порт. '
              'Прогресс в браузере на этом адресе хранится отдельно.', flush=True)
        return LocalServer((host, 0), Preview)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, help='фиксированный порт локального сервера, 0 для автоматического выбора')
    parser.add_argument('--build-only', action='store_true', help='собрать без запуска сервера')
    parser.add_argument('--force', action='store_true', help='пересобрать независимо от версии')
    args = parser.parse_args()
    if args.port is not None and not 0 <= args.port <= 65535:
        parser.error('Укажите порт от 0 до 65535.')
    try:
        prepare(args.force)
    except subprocess.CalledProcessError as error:
        raise SystemExit(error.returncode) from None
    if args.build_only:
        print('Готово.', SITE / 'index.html')
        return
    try:
        server = open_server(args.port)
    except OSError as error:
        raise SystemExit(f'Не удалось открыть порт {args.port if args.port is not None else DEFAULT_PORT}. Выберите другой через --port. {error}') from None
    with server:
        print(f'http://127.0.0.1:{server.server_port}/   Остановить сервер — Ctrl+C', flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    # Перенаправленный вывод в Windows может получить кодировку без кириллицы.
    sys.stdout.reconfigure(encoding='utf8')
    sys.stderr.reconfigure(encoding='utf8', errors='backslashreplace')
    main()
