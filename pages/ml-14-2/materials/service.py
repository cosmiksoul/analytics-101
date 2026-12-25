import json, math

def choose(r):
    if not isinstance(r, dict) or not isinstance(r.get("id"), str) or not r["id"].strip():
        raise ValueError("id")
    x, t = r.get("km"), r.get("route_ms")
    def valid(v):
        return type(v) in (float, int) and 0 <= v <= 1e9 and math.isfinite(v)
    def reply(minutes, source, reason):
        return dict(id=r["id"], minutes=minutes, source=source, reason=reason)
    if not valid(t) or t > 120:
        return reply(29, "median", "route_late")
    if not valid(x) or x > 30 or r.get("unit") != "km":
        return reply(29, "median", "distance")
    if r.get("zone") not in ("east", "west") or t + 20 > 120:
        reason = "zone" if r.get("zone") not in ("east", "west") else "model_late"
        return reply(22 if x < 3 else 38, "rule", reason)
    return reply(19 + 4*x, "linear-v2", "ok")

def app(env, start_response):
    try:
        n = int(env.get("CONTENT_LENGTH") or "0")
        if env["REQUEST_METHOD"] != "POST" or not 1 <= n <= 8192:
            raise ValueError("input")
        data = choose(json.loads(env["wsgi.input"].read(n)))
        status = "200 OK"
    except (ValueError, RecursionError):
        data, status = {"error":"bad request"}, "400 Bad Request"
    start_response(status, [("Content-Type","application/json")])
    return [json.dumps(data).encode()]

if __name__ == "__main__":
    from wsgiref.simple_server import make_server
    with make_server("127.0.0.1", 8765, app) as httpd:
        httpd.serve_forever()
