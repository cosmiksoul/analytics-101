"""Одинаковые условия для архивов уроков и общих данных."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def notice():
    parts = [(ROOT / path).read_text('utf-8').strip() for path in ('LICENSE', 'LICENSES/MIT.txt')]
    return ('\n\n'.join(parts) + '\n').encode('utf-8')


def add_license(folder):
    (folder / 'LICENSE.txt').write_bytes(notice())
