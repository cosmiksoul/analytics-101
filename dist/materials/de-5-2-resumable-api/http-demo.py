# Локальная демонстрация HTTP. Внешние адреса не используются.
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import build_opener, ProxyHandler
from urllib.error import HTTPError
import json
import sqlite3
from client import collect
from example import fake_get

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        url = urlsplit(self.path)
        query = parse_qs(url.query)
        cursor = query.get("cursor", ["start"])[0]
        if url.path != "/orders" or query.get("snapshot") != ["v1"] or cursor not in ("start","c1","c2"):
            self.send_error(400)
            return
        status, retry, body = fake_get(cursor)
        self.send_response(status)
        if retry:
            self.send_header("Retry-After", retry)
        self.send_header("Content-Type","application/json")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode("utf-8"))

opener = build_opener(ProxyHandler({}))

def get(cursor):
    args = {"snapshot": "v1"}
    if cursor != "start":
        args["cursor"] = cursor
    url = f"http://127.0.0.1:{server.server_port}/orders?" + urlencode(args)
    try:
        with opener.open(url, timeout=3) as reply:
            return reply.status, None, json.load(reply)
    except HTTPError as exc:
        with exc:
            return exc.code, exc.headers.get("Retry-After"), {}

with HTTPServer(("127.0.0.1", 0), Handler) as server:
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    db = sqlite3.connect(":memory:")
    try:
        collect(db, get)
        rows = db.execute("SELECT * FROM orders ORDER BY id").fetchall()
        print(rows)
        assert rows == [(1017, 2860), (1068, 4460), (1082, 2040)]
    finally:
        server.shutdown()
        worker.join()
        db.close()
