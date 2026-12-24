from tempfile import TemporaryDirectory
from pathlib import Path
from loader import load

data = "1017,cancelled,2860\n1068,paid,4460\n1082,paid,2040\n"
with TemporaryDirectory() as folder:
    source = Path(folder) / "day.csv"
    report = Path(folder) / "sales.txt"
    source.write_text(data, encoding="utf8")
    added = 0
    for attempt in (1, 2):
        added += load(source, report)
        actual = int(report.read_text(encoding="utf8"))
        print(attempt, "прибавление", added, "замена", actual)
        assert actual == 6500
    assert added == 13000
