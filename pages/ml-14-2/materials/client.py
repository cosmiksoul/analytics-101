import json
from urllib.request import urlopen
from pathlib import Path
for item in json.loads(Path("orders.json").read_text(encoding="utf-8")):
    with urlopen("http://127.0.0.1:8765/", data=json.dumps(item).encode(), timeout=2) as res:
        print(json.load(res))
