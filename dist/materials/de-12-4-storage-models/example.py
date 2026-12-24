import json
import sqlite3

items = [(1, "Воронка", "белый"), (2, "Фильтры", "белый"),
         (3, "Кувшин", "синий"), (4, "Чайник", "белый")]
edges = [(1, 2), (1, 3), (2, 4), (3, 4), (4, 1)]
db = sqlite3.connect(":memory:")
db.executescript("""
    CREATE TABLE catalog(id INTEGER PRIMARY KEY, name TEXT, colour TEXT);
    CREATE TABLE edge(src INT, dst INT, PRIMARY KEY(src, dst));
""")
db.executemany("INSERT INTO catalog VALUES (?,?,?)", items)
db.executemany("INSERT INTO edge VALUES (?,?)", edges)
documents = {k: json.dumps({"name": name, "colour": colour}, ensure_ascii=False)
             for k, name, colour in items}
white = [k for k in documents if json.loads(documents[k])["colour"] == "белый"]
rows = db.execute("SELECT id FROM catalog WHERE colour='белый' ORDER BY id")
assert white == [k for (k,) in rows] == [1, 2, 4]
print("Белый цвет", white)
for limit in [1, 2, 3]:
    found = db.execute("""
        WITH RECURSIVE walk(id, depth) AS (
          SELECT 1, 0
          UNION
          SELECT e.dst, w.depth + 1 FROM walk w JOIN edge e ON e.src = w.id
          WHERE w.depth < ?
        )
        SELECT id, min(depth) FROM walk WHERE id <> 1 GROUP BY id ORDER BY id
    """, (limit,)).fetchall()
    print("Глубина", limit, found)
    assert len(found) == (2 if limit == 1 else 3)
db.close()
