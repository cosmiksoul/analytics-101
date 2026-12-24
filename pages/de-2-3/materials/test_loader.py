from pathlib import Path
import pytest
from loader import amount, load

DATA = "1017,cancelled,2860\n1068,paid,4460\n1082,paid,2040\n"

@pytest.mark.parametrize("rows,expected", [
    ([("a", "paid", "4460")], 4460),
    ([("b", "cancelled", "2860")], 0),
    ([("c", "paid", "4460"), ("d", "paid", "2040")], 6500),
])
def test_amount(rows, expected):
    assert amount(rows) == expected

@pytest.mark.parametrize("bad,reason", [
    ("", "пустой день"),
    (DATA + "1082,paid,2040\n", "ошибка номера"),
    ("1082,other,2040\n", "ошибка данных")
])
def test_rejected(tmp_path, bad, reason):
    source, report = tmp_path / "day.csv", tmp_path / "sales.txt"
    source.write_text(bad, encoding="utf8")
    report.write_text("17", encoding="utf8")
    with pytest.raises(ValueError, match=reason):
        load(source, report)
    assert report.read_text(encoding="utf8") == "17"

def test_repeat(tmp_path):
    source, report = tmp_path / "day.csv", tmp_path / "sales.txt"
    source.write_text(DATA, encoding="utf8")
    load(source, report)
    assert report.read_text(encoding="utf8") == "6500"
    load(source, report)
    assert report.read_text(encoding="utf8") == "6500"

def test_corrected(tmp_path):
    source, report = tmp_path / "day.csv", tmp_path / "sales.txt"
    source.write_text(DATA, encoding="utf8")
    load(source, report)
    source.write_text(DATA.replace("1068,paid", "1068,cancelled"), encoding="utf8")
    load(source, report)
    assert report.read_text(encoding="utf8") == "2040"
