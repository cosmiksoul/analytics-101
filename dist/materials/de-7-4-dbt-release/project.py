from pathlib import Path

root = Path("shop_74")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_74
profile: local_shop
version: '1.0'
config-version: 2
""".lstrip(), encoding="utf-8")

path = root / "profiles.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
local_shop:
  target: dev
  outputs:
    dev:
      type: duckdb
      path: shop.duckdb
      schema: main
      threads: 1
""".lstrip(), encoding="utf-8")

path = root / "models/sales_v1.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select created_day, amount as amount
from {{ ref('base') }}
""".lstrip(), encoding="utf-8")

path = root / "models/sales_v2.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select created_day, amount * 100 as paid_kopecks
from {{ ref('base') }}
""".lstrip(), encoding="utf-8")

path = root / "models/base.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select created_day, sum(case when status='paid' then amount else 0 end)::bigint as amount
from {{ ref('state') }} group by created_day
""".lstrip(), encoding="utf-8")

path = root / "models/schema.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
models:
  - name: sales
    latest_version: 2
    versions:
      - v: 1
      - v: 2
""".lstrip(), encoding="utf-8")

path = root / "models/report_old.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select created_day, amount from {{ ref('sales', v=1) }}
""".lstrip(), encoding="utf-8")

path = root / "models/report_new.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select created_day, paid_kopecks from {{ ref('sales', v=2) }}
""".lstrip(), encoding="utf-8")

path = root / "seeds/state.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
created_day,order_id,status,amount
2026-03-08,1082,paid,2040
2026-03-08,1017,cancelled,2860
2026-03-08,1068,paid,4460
""".lstrip(), encoding="utf-8")

path = root / "test_release.py"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
import duckdb
from datetime import date

def test_consumers():
    with duckdb.connect("shop.duckdb", read_only=True) as con:
        old = con.sql("select created_day, amount from report_old").fetchall()
        new = con.sql("select created_day, paid_kopecks from report_new").fetchall()
        assert old == [(date(2026, 3, 8), 6500)]
        assert new == [(date(2026, 3, 8), 650000)]
        assert old[0][1] * 100 == new[0][1]
""".lstrip(), encoding="utf-8")

path = root / "requirements.txt"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
dbt-core==1.10.15
dbt-duckdb==1.10.0
duckdb==1.4.3
pytest==8.4.2
""".lstrip(), encoding="utf-8")

path = root / ".github/workflows/check.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: Check sales views
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    env:
      DBT_SEND_ANONYMOUS_USAGE_STATS: "false"
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: python -m pip install -r requirements.txt
      - run: dbt build --profiles-dir .
      - run: python -m pytest -q
""".lstrip(), encoding="utf-8")

print(root.resolve())
