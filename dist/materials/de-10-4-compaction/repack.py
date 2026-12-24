from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory

import pyarrow as pa
from pyiceberg.catalog.sql import SqlCatalog
from pyiceberg.expressions import EqualTo


def rows(data):
    return Counter(zip(*(c.to_pylist() for c in data.columns)))


def paths(scan):
    return {task.file.file_path for task in scan.plan_files()}


with TemporaryDirectory() as root:
    catalog = SqlCatalog("local", uri="sqlite:///:memory:",
                         warehouse=Path(root).resolve().as_posix())
    catalog.create_namespace("demo")
    data = pa.table({"day": [7]+[8]*6, "id": list(range(7)),
                     "amount": [900, 80, 50, 50, 70, 90, 60]})
    t = catalog.create_table("demo.receipts", schema=data.schema)
    for i in range(7):
        t.append(data.slice(i, 1))
    old = t.current_snapshot().snapshot_id
    before = t.scan(snapshot_id=old)
    sunday = EqualTo("day", 8)
    t.overwrite(t.scan(row_filter=sunday).to_arrow(), overwrite_filter=sunday)
    now = t.scan()
    # Читаем старый снимок только после успешного обновления.
    original = t.scan(snapshot_id=old).to_arrow()
    assert rows(original) == rows(now.to_arrow()) == rows(data)
    first, last = paths(before), paths(now)
    print("files", len(first), len(last), "shared", len(first & last))
    print("rows", original.num_rows, now.to_arrow().num_rows)
    print("old only", len(first - last))
    for path in sorted(first - last):
        print("still needed:", Path(path).name)
    assert (len(first), len(last), len(first & last)) == (7, 2, 1)
    catalog.engine.dispose()
