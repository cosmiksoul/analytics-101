from pathlib import Path

root = Path("shop_73")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_73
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

path = root / "models/daily.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='incremental', unique_key='created_day',
          incremental_strategy='delete+insert') }}

with available as (
 select * from {{ ref('events') }}
 where phase <= {{ var('stage',1) }}
), touched as (
 select distinct created_day from available
 {% if is_incremental() %}
 where phase = {{ var('stage',1) }}
 {% endif %}
), ranked as (
 select *, row_number() over(partition by order_id order by changed_at desc) as pos
 from available join touched using(created_day)
)
select created_day, sum(case when status='paid' then amount else 0 end) paid_rub
from ranked where pos=1 group by created_day
""".lstrip(), encoding="utf-8")

path = root / "models/full_daily.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='table') }}
with latest as (
 select order_id, created_day, amount, arg_max(status,changed_at) as last_status
 from {{ ref('events') }} where phase <= {{ var('stage',1) }}
 group by order_id,created_day,amount
)
select created_day, sum(case when last_status='paid' then amount else 0 end) paid_rub
from latest group by created_day
""".lstrip(), encoding="utf-8")

path = root / "models/schema.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
models:
  - name: daily
    columns:
      - name: created_day
        data_tests: [not_null, unique]
""".lstrip(), encoding="utf-8")

path = root / "seeds/events.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
order_id,created_day,amount,changed_at,status,phase
1082,2026-03-08,2040,2026-03-08 10:25:42,created,1
1082,2026-03-08,2040,2026-03-08 10:52:42,paid,1
1017,2026-03-08,2860,2026-03-08 16:54:49,created,1
1017,2026-03-08,2860,2026-03-08 16:57:49,paid,1
1068,2026-03-08,4460,2026-03-08 23:38:59,created,1
1068,2026-03-08,4460,2026-03-09 00:09:59,paid,1
1017,2026-03-08,2860,2026-03-11 14:57:49,cancelled,2
2010,2026-03-09,700,2026-03-09 16:00:00,paid,1
2010,2026-03-09,700,2026-03-11 15:00:00,cancelled,2
2011,2026-03-10,900,2026-03-10 09:00:00,paid,1
""".lstrip(), encoding="utf-8")

path = root / "tests/both_ways.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
with left_only as (
 select * from {{ ref('daily') }} except all select * from {{ ref('full_daily') }}
), right_only as (
 select * from {{ ref('full_daily') }} except all select * from {{ ref('daily') }}
)
select 'incremental' as side,* from left_only
union all
select 'full' as side,* from right_only
""".lstrip(), encoding="utf-8")

print(root.resolve())
