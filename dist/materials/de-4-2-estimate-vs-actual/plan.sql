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
CREATE INDEX ordered_by_client ON orders(buyer);
-- После анализа у 108 было только 180 строк. Догружаем 60 тысяч.
INSERT INTO orders
SELECT 2000000+n,108,date '2026-06-30',2040,true
FROM generate_series(0,59999) g(n);

-- Для каждого заказа две позиции с суммой ровно в половину заказа.
CREATE TEMP TABLE lines AS
SELECT o.id AS order_id,k AS line_no,amount/2 AS part
FROM orders o CROSS JOIN generate_series(1,2) q(k);
CREATE INDEX line_ref ON lines(order_id);
ANALYZE lines;

EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
SELECT SUM(l.part) FROM orders o JOIN lines l ON l.order_id=o.id
WHERE o.buyer=108;

ANALYZE orders;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY OFF)
SELECT SUM(l.part) FROM orders o JOIN lines l ON l.order_id=o.id
WHERE o.buyer=108;
SELECT COUNT(*), SUM(l.part) FROM orders o JOIN lines l ON l.order_id=o.id
WHERE o.buyer=108;
