import json
from pathlib import Path
from service import choose

orders = json.loads(Path("orders.json").read_text(encoding="utf-8"))
for order in orders:
    result = choose(order)
    print(result["id"], result["minutes"],
          result["source"], result["reason"])
