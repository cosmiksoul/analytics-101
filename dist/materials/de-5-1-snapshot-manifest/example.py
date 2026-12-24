import csv
import hashlib
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory

manifest = json.loads(Path("manifest.json").read_text(encoding="utf-8"))
empty = json.loads(Path("zero.json").read_text(encoding="utf-8"))
names = ["part-1.csv", "part-2.csv"]
original = [(name, Path(name).read_bytes()) for name in names]

def validate(parts, control):
    expected = control["files"]
    if sorted(name for name, _ in parts) != sorted(expected):
        raise ValueError("состав файлов")
    orders = {}
    for name, raw in parts:
        spec = expected[name]
        if hashlib.sha256(raw).hexdigest() != spec["sha256"]:
            raise ValueError("байты файла " + name)
        reader = csv.reader(io.StringIO(raw.decode("utf-8"), newline=""), strict=True)
        if next(reader, []) != ["id", "amount", "item"]:
            raise ValueError("заголовок")
        count = 0
        for key, value, item in reader:
            key, value = int(key), int(value)
            if key <= 0 or key in orders or value < 0 or not item.strip():
                raise ValueError("поля заказа")
            orders[key] = value
            count += 1
        if count != spec["rows"]:
            raise ValueError("число строк")
    if (len(orders), sum(orders.values())) != (control["rows"], control["total"]):
        raise ValueError("итог")
    return orders

one, two = original
cases = {
    "full": original,
    "zero": [("zero.csv", Path("zero.csv").read_bytes())],
    "missing": [one],
    "repeat": [one, two, two],
    "encoding": [one, (two[0], two[1].decode("utf-8").encode("cp1251"))],
}
with TemporaryDirectory() as tmp:
    for label, parts in cases.items():
        try:
            data = validate(parts, empty if label == "zero" else manifest)
        except (ValueError, csv.Error) as exc:
            folder = Path(tmp) / "rejected" / label
            folder.mkdir(parents=True)
            for i, (_, raw) in enumerate(parts):
                (folder / f"{i}.csv").write_bytes(raw)
            print(label, "отклонён:", exc)
            assert label not in ("full", "zero") and len(list(folder.iterdir())) == len(parts)
        else:
            print(label, "принят:", len(data), sum(data.values()))
            if label == "zero":
                assert data == {}
            else:
                assert label == "full" and data == {1017: 2860, 1068: 4460, 1082: 2040}
