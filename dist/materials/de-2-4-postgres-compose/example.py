from pathlib import Path
import sqlite3

folder = Path(__file__).resolve().parent
db = sqlite3.connect(":memory:")
db.executescript((folder / "shop.sql").read_text(encoding="utf8"))
query = (folder / "check.sql").read_text(encoding="utf8")
orders, events = db.execute(query).fetchone()
print("Заказов", orders, "событий", events)
assert (orders, events) == (231, 483)
db.close()
