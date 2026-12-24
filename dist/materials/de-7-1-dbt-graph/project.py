from pathlib import Path

root = Path("shop_71")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_71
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

path = root / "models/sources.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
sources:
  - name: shop
    schema: main
    tables:
      - name: status_log
""".lstrip(), encoding="utf-8")

path = root / "models/stg_events.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='view') }}
select cast(order_id as integer) as order_id,
       cast(created_day as date) as created_day,
       cast(amount as integer) as amount,
       cast(changed_at as timestamp) as changed_at, trim(status) as status
from {{ source('shop','status_log') }}
""".lstrip(), encoding="utf-8")

path = root / "models/latest.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
with ranked as (
 select *, row_number() over (
  partition by order_id order by changed_at desc
 ) as pos
 from {{ ref('stg_events') }}
 where changed_at < timestamp '2026-03-12 00:00:00'
)
select order_id, created_day, amount, status, status = 'paid' as is_paid
from ranked where pos = 1
""".lstrip(), encoding="utf-8")

path = root / "models/daily.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='table') }}
select created_day, sum(case when is_paid then amount else 0 end) as paid_rub
from {{ ref('latest') }} group by created_day
""".lstrip(), encoding="utf-8")

path = root / "models/paid_orders.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select order_id, amount from {{ ref('latest') }} where is_paid
""".lstrip(), encoding="utf-8")

path = root / "seeds/status_log.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
order_id,created_day,amount,changed_at,status
1082,2026-03-08,2040,2026-03-08 10:25:42,created
1082,2026-03-08,2040,2026-03-08 10:52:42,paid
1017,2026-03-08,2860,2026-03-08 16:54:49,created
1017,2026-03-08,2860,2026-03-08 16:57:49,paid
1068,2026-03-08,4460,2026-03-08 23:38:59,created
1068,2026-03-08,4460,2026-03-09 00:09:59,paid
1017,2026-03-08,2860,2026-03-11 14:57:49,cancelled
""".lstrip(), encoding="utf-8")

print(root.resolve())
