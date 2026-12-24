import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from types import SimpleNamespace
from airflow.exceptions import AirflowFailException

with patch("airflow.sdk.Connection.get") as connect:
    import parts_dag as p
    connect.assert_not_called()

assert p.shop_parts.get_task("publish").upstream_task_ids == {"discover", "process"}
with TemporaryDirectory() as folder:
    base = Path(folder) / "2026-03-08"
    base.mkdir()
    names = ["north", "south", "web"]
    (base / "parts.json").write_text(json.dumps({"parts":names}), encoding="utf-8")
    for part, amount in zip(names, [2040, 0, 4460]):
        obj = {"part":part, "amount":amount}
        (base / (part + ".json")).write_text(json.dumps(obj), encoding="utf-8")
    conn = SimpleNamespace(extra_dejson={"root": folder})
    with patch.object(p.Connection, "get", return_value=conn):
        parts = p.shop_parts.get_task("discover").python_callable()
        process = p.shop_parts.get_task("process").python_callable
        results = [process(part) for part in parts]
        publish = p.shop_parts.get_task("publish").python_callable
        try:
            publish(parts, results[:-1])
        except AirflowFailException:
            assert not (base / "daily.json").exists()
        else:
            raise AssertionError("incomplete")
        assert publish(parts, results) == 6500
        assert p.shop_consumer.get_task("read_total").python_callable() == 6500
print("ok")
