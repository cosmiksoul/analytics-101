"""Обновить три архива итогового проекта DA, не пересобирая остальные главы.

Запуск из корня: python tools/build_da_final.py. Нужны Node, Playwright и Chromium.
"""
import json
import subprocess
import sys
import zipfile

from build_materials import ROOT, DIST, build, matlib
from da_final_data import make
from material_license import add_license


def main():
    make()
    manifest = DIST / 'index.json'
    data = json.loads(manifest.read_text('utf8'))
    for i in [1, 2, 3]:
        pid = f'da-12-{i}'
        if not build(pid):
            raise SystemExit(f'Проверка {pid} не пройдена')
        stem = json.loads((ROOT / 'pages' / pid / 'meta.json').read_text('utf8'))['file']
        folder = DIST / stem
        subprocess.run([sys.executable, 'build.py', pid], cwd=ROOT, check=True)
        subprocess.run(['node', 'tools/export_md.js', (DIST.parent / 'standalone' / (stem + '.html')).as_posix(),
                        str(folder / (stem + '.md'))], cwd=ROOT, check=True)
        listed = dict(matlib._page(pid, 'materials'))
        add_license(folder)
        files = []
        archive = DIST / (stem + '.zip')
        with zipfile.ZipFile(archive, 'w') as bundle:
            for file in sorted(folder.iterdir()):
                name = file.name
                path = stem + '/' + name
                raw = file.read_bytes().replace(b'\r\n', b'\n')
                file.write_bytes(raw)
                bundle.writestr(zipfile.ZipInfo(path), raw, compress_type=zipfile.ZIP_DEFLATED)
                files.append(dict(path='materials/' + path, name=name, bytes=len(raw), about=listed.get(name, '')))
        data['pages'][pid] = dict(file=stem, zip='materials/' + archive.name, zipBytes=archive.stat().st_size,
                                  files=files, shared=[])
    manifest.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
