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

-- Два фильтра без индекса по покупателю.
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) SELECT SUM(amount) FROM orders WHERE buyer=108 AND day>='2026-03-08' AND day<'2026-03-15';
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) SELECT SUM(amount) FROM orders WHERE buyer=7 AND day>='2026-01-01' AND day<'2026-06-30';
CREATE INDEX by_client_day ON orders(buyer,day);
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) SELECT SUM(amount) FROM orders WHERE buyer=108 AND day>='2026-03-08' AND day<'2026-03-15';
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) SELECT SUM(amount) FROM orders WHERE buyer=7 AND day>='2026-01-01' AND day<'2026-06-30';

-- Альтернативный порядок для первого запроса в копии.
CREATE TEMP TABLE reversed AS SELECT * FROM orders ORDER BY id;
CREATE INDEX by_day_client ON reversed(day,buyer);
ANALYZE reversed;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF) SELECT SUM(amount) FROM reversed WHERE buyer=108 AND day>='2026-03-08' AND day<'2026-03-15';
SELECT SUM(amount) FROM orders WHERE buyer=108 AND day>='2026-03-08' AND day<'2026-03-15';
SELECT SUM(amount) FROM orders WHERE buyer=7 AND day>='2026-01-01' AND day<'2026-06-30';
