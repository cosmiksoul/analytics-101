from pathlib import Path
from tempfile import TemporaryDirectory

import pyarrow as pa
from pyiceberg.catalog.sql import SqlCatalog
from pyiceberg.expressions import EqualTo

with TemporaryDirectory() as root:
    warehouse = Path(root).resolve().as_posix()
    catalog = SqlCatalog("intro", uri="sqlite:///:memory:", warehouse=warehouse)
    catalog.create_namespace("demo")
    first = pa.table({"day": [7, 8], "amount": [900, 4900]})
    t = catalog.create_table("demo.sales", schema=first.schema)
    t.append(first)
    old = t.current_snapshot().snapshot_id
    old_field = t.schema().find_field("amount").field_id
    t.overwrite(pa.table({"day": [8], "amount": [9360]}),
                overwrite_filter=EqualTo("day", 8))
    new = t.current_snapshot().snapshot_id
    assert old != new
    with t.update_schema() as change:
        change.rename_column("amount", "paid_rub")
    assert t.schema().find_field("paid_rub").field_id == old_field
    assert t.current_snapshot().snapshot_id == new
    print("field id", old_field)
    for label, sid, check in [("before", old, 5800), ("after", new, 10260)]:
        snap = t.snapshot_by_id(sid)
        scan = t.scan(snapshot_id=sid)
        data = scan.to_arrow()
        # Историческая схема может сохранить прежнее имя поля.
        col = "paid_rub" if "paid_rub" in data.column_names else "amount"
        total = sum(data[col].to_pylist())
        print(label, "manifests", len(snap.manifests(t.io)),
              "files", len(list(scan.plan_files())), "sum", total)
        assert total == check and data.num_rows == 2
    print("current", t.scan().to_arrow().column_names)
    catalog.engine.dispose()
