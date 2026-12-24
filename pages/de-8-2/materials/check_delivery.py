from tempfile import TemporaryDirectory
from pathlib import Path
from delivery_dag import shop_delivery, read_manifest

assert set(shop_delivery.task_ids) == {"locate","choose","load","record_zero"}
assert shop_delivery.get_task("locate").retries == 2
choose = shop_delivery.get_task("choose").python_callable
with TemporaryDirectory() as root:
    path = Path(root) / "2026-03-08"
    path.mkdir()
    (path / "manifest.json").write_text(
        '{"day":"2026-03-08","complete":true,"rows":3}', encoding="utf-8")
    (path / "orders.json").write_text("[1082,1017,1068]", encoding="utf-8")
    info = read_manifest(root, "2026-03-08")
    assert choose(info) == "load"
    assert shop_delivery.get_task("load").python_callable(info) == 3
    assert choose({"rows":0}) == "record_zero"
    (path / "orders.json").write_text("[1082,1017]", encoding="utf-8")
    try:
        read_manifest(root, "2026-03-08")
    except ValueError:
        print("short file detected")
    else:
        raise AssertionError("missing order")
