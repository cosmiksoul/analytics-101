from pathlib import Path

root = Path("shop_91")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_91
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

path = root / "models/source.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
sources:
  - name: cashdesk
    schema: main
    config:
      loaded_at_field: received_at
      freshness:
        warn_after: {count: 30, period: minute}
        error_after: {count: 60, period: minute}
    tables:
      - name: hourly_heartbeat
""".lstrip(), encoding="utf-8")

path = root / "heartbeat.py"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
import sys
import duckdb

# Пишем только в локальный профиль учебного проекта.
minutes = int(sys.argv[1])
with duckdb.connect("shop.duckdb") as con:
    con.execute("create or replace table hourly_heartbeat(received_at timestamp)")
    con.execute('''insert into hourly_heartbeat
        select (current_timestamp at time zone 'UTC') - ? * interval '1 minute' ''',
        [minutes])
""".lstrip(), encoding="utf-8")

print(root.resolve())
