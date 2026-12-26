"""Проверки команды локального просмотра без перезаписи рабочей сборки."""
from contextlib import redirect_stdout
from io import StringIO
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from threading import Thread
import unittest
from unittest.mock import patch
from urllib.request import urlopen

if __package__:
    from . import preview
else:
    import preview


class CommandLineTest(unittest.TestCase):
    def test_redirected_output(self):
        help_text = subprocess.check_output(
            [sys.executable, preview.__file__, '--help'],
            env=dict(os.environ, PYTHONIOENCODING='cp1250'))
        self.assertIn('Собрать и проверить', help_text.decode('utf8'))


class PreviewTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        home = Path(tmp.name)
        self.root = home
        self.site = home / 'site'
        self.stamp = home / 'dist/.preview.json'
        self.material = home / 'dist/materials/test.zip'
        self.material.parent.mkdir(parents=True)
        self.material.write_bytes(b'original')
        self.source = home / 'engine/test.js'
        self.source.parent.mkdir()
        self.source.write_text('v1', encoding='utf8')
        self.version = 'abcd123'
        self.runs = []
        self.failure = None
        for change in (patch.multiple(preview, ROOT=home, SITE=self.site, STAMP=self.stamp),
                       patch.object(preview.shutil, 'which', return_value='node'),
                       patch.object(preview.subprocess, 'check_output', side_effect=lambda *a, **k: self.version),
                       patch.object(preview.subprocess, 'run', side_effect=self.build)):
            change.start()
            self.addCleanup(change.stop)

    def build(self, cmd, **kwargs):
        self.runs.append(cmd[1])
        if self.failure == cmd[1]:
            raise subprocess.CalledProcessError(1, cmd)
        if cmd[1] == 'tools/build_site.py':
            self.site.mkdir(exist_ok=True)
            (self.site / 'index.html').write_bytes(b'fresh')

    def test_build(self):
        with redirect_stdout(StringIO()):
            preview.prepare()
            steps = ['build.py', 'tools/build_site.py', 'tools/check_site.py']
            self.assertEqual(self.runs, steps)
            preview.prepare()
            self.assertEqual(self.runs, steps)
            self.source.write_text('changed', encoding='utf8')
            preview.prepare()
            self.source.unlink()
            preview.prepare()
            (self.site / 'index.html').unlink()
            preview.prepare()
            self.version = 'abcd124'
            preview.prepare()
            preview.prepare(force=True)
            self.assertEqual(self.runs, steps * 6)
            self.assertEqual(self.material.read_bytes(), b'original')

    def test_failure(self):
        with redirect_stdout(StringIO()):
            preview.prepare()
            self.failure = 'tools/check_site.py'
            with self.assertRaises(subprocess.CalledProcessError):
                preview.prepare(force=True)
            self.assertFalse(self.stamp.exists())

    def test_change_during_build(self):
        def changed(cmd, **kwargs):
            self.build(cmd, **kwargs)
            self.source.write_text('v2 is newer', encoding='utf8')

        with patch.object(preview.subprocess, 'run', side_effect=changed), redirect_stdout(StringIO()):
            with self.assertRaisesRegex(SystemExit, 'изменились исходники'):
                preview.prepare()
            self.assertFalse(self.stamp.exists())

    def test_missing_node(self):
        with patch.object(preview.shutil, 'which', return_value=None), redirect_stdout(StringIO()):
            with self.assertRaisesRegex(SystemExit, 'Node.js'):
                preview.prepare()
            self.assertEqual(self.runs, [])

    def test_busy_port(self):
        with preview.open_server(0) as active, redirect_stdout(StringIO()):
            with patch.object(preview, 'DEFAULT_PORT', active.server_port):
                with preview.open_server(None) as alternate:
                    self.assertNotEqual(alternate.server_port, active.server_port)
                    self.assertEqual(alternate.server_address[0], '127.0.0.1')
                with self.assertRaises(OSError):
                    preview.open_server(active.server_port)

    def test_address(self):
        with redirect_stdout(StringIO()):
            preview.prepare()
        with preview.open_server(0) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                with urlopen(f'http://127.0.0.1:{server.server_port}/', timeout=10) as r:
                    self.assertEqual(r.headers.get('Cache-Control'), 'no-store')
                    self.assertEqual(r.read(), b'fresh')
            finally:
                server.shutdown()
                thread.join()


if __name__ == '__main__':
    unittest.main()
