-- PostgreSQL 16. 180 суток по 1 000 заказов. Зерно 17.
-- Номер слота 0..999 отличается от физического номера вставки.
-- У клиента 7 по 400 заказов в день, у 100..699 по одному.
CREATE TEMP TABLE orders (
    id integer PRIMARY KEY, buyer integer NOT NULL, day date NOT NULL,
    amount integer NOT NULL, paid boolean NOT NULL
);
INSERT INTO orders
SELECT 1000000+n, CASE WHEN slot<400 THEN 7 ELSE slot-300 END,
       date '2026-01-01'+n/1000,
       (ARRAY[2040,2860,4460])[1+((n+17)%3)], true
FROM (
    SELECT n,(n*37+17)%1000 AS slot
    FROM generate_series(0,179999) g(n)
) s ORDER BY n;
ANALYZE orders;
CREATE TEMP TABLE periods (LIKE orders) PARTITION BY RANGE(day);
CREATE TEMP TABLE quarter1 PARTITION OF periods
  FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TEMP TABLE quarter2 PARTITION OF periods
  FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
INSERT INTO periods SELECT * FROM orders ORDER BY id;
ANALYZE periods;
CREATE TEMP TABLE daily(day date PRIMARY KEY, total bigint NOT NULL);
INSERT INTO daily SELECT day,SUM(amount) FROM periods WHERE paid GROUP BY day;
ANALYZE daily;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
SELECT SUM(amount) FROM orders
WHERE paid AND day>='2026-01-01' AND day<'2026-04-01';
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
SELECT SUM(amount) FROM periods
WHERE paid AND day>='2026-01-01' AND day<'2026-04-01';
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
SELECT SUM(total) FROM daily
WHERE day>='2026-01-01' AND day<'2026-04-01';
SELECT SUM(total) FROM daily WHERE day<'2026-04-01';

-- Отмена за 8 марта. Исправляем источник и сводку вместе.
BEGIN;
UPDATE periods SET paid=false WHERE day='2026-03-08' AND id=1066000;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
INSERT INTO daily(day,total)
SELECT date '2026-03-08', COALESCE(SUM(amount),0)
FROM periods WHERE paid AND day='2026-03-08'
ON CONFLICT(day) DO UPDATE SET total=excluded.total;
COMMIT;
SELECT (SELECT SUM(total) FROM daily WHERE day<'2026-04-01') AS daily_total,
       (SELECT SUM(amount) FROM periods WHERE paid AND day<'2026-04-01') AS from_orders;
