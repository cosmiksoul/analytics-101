from pathlib import Path

root = Path("shop_92")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_92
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

path = root / "models/paid_v1.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='table', contract={'enforced':true}) }}
select cast(order_id as bigint) as order_id, cast(amount as bigint) as amount_rub
from {{ ref('source_v1') }}
""".lstrip(), encoding="utf-8")

path = root / "models/paid_v2.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
{{ config(materialized='table', contract={'enforced':true}) }}
select cast(order_id as bigint) as order_id, cast(amount as bigint) as amount_kop
from {{ ref('source_v2') }}
""".lstrip(), encoding="utf-8")

path = root / "models/schema.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
models:
  - name: paid_v1
    columns:
      - name: order_id
        data_type: bigint
        data_tests: [unique, not_null]
      - name: amount_rub
        data_type: bigint
        description: Whole rubles
  - name: paid_v2
    columns:
      - name: order_id
        data_type: bigint
        data_tests: [unique, not_null]
      - name: amount_kop
        data_type: bigint
        description: Kopecks
""".lstrip(), encoding="utf-8")

path = root / "seeds/source_v1.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
order_id,amount
1082,2040
1068,4460
""".lstrip(), encoding="utf-8")

path = root / "seeds/source_v2.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
order_id,amount
1082,204000
1068,446000
""".lstrip(), encoding="utf-8")

path = root / "tests/check_units.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
with expected as (
    select * from (values (1082,2040),(1068,4460)) t(order_id,rub)
)
select * from expected
full outer join {{ ref('paid_v1') }} using(order_id)
full outer join {{ ref('paid_v2') }} using(order_id)
where rub is null or amount_rub is distinct from rub
   or amount_kop is distinct from rub * 100
""".lstrip(), encoding="utf-8")

print(root.resolve())
