from pathlib import Path

root = Path("shop_72")
root.mkdir()  # Не перезаписываем существующий проект

path = root / "dbt_project.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
name: shop_72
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

path = root / "models/orders.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
select * from {{ ref('orders_batch') }}
""".lstrip(), encoding="utf-8")

path = root / "models/schema.yml"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
version: 2
models:
  - name: orders
    columns:
      - name: order_id
        data_tests: [not_null, unique]
      - name: customer_id
        data_tests:
          - not_null
          - relationships:
              arguments:
                to: ref('customers')
                field: customer_id
      - name: status
        data_tests:
          - not_null
          - accepted_values:
              arguments:
                values: ['created', 'paid', 'cancelled']
      - name: amount
        data_tests: [not_null]
      - name: day
        data_tests: [not_null]
""".lstrip(), encoding="utf-8")

path = root / "seeds/orders_batch.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
order_id,customer_id,day,status,amount
1082,113,2026-03-08,paid,2040
1017,103,2026-03-08,cancelled,2860
1068,111,2026-03-08,paid,4460
""".lstrip(), encoding="utf-8")

path = root / "seeds/customers.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
customer_id
113
103
111
""".lstrip(), encoding="utf-8")

path = root / "seeds/control.csv"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
day,n,paid_rub
2026-03-08,3,6500
""".lstrip(), encoding="utf-8")

path = root / "tests/reconcile.sql"
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text(r"""
with actual as (
 select day, count(*) n, sum(case when status='paid' then amount else 0 end) paid_rub
 from {{ ref('orders') }} group by day
)
select a.day actual_day, c.day expected_day, a.n actual_n, c.n expected_n,
       a.paid_rub actual_sum, c.paid_rub expected_sum
from actual a full outer join {{ ref('control') }} c using(day)
where a.day is null or c.day is null
   or a.n is distinct from c.n or a.paid_rub is distinct from c.paid_rub
""".lstrip(), encoding="utf-8")

print(root.resolve())
