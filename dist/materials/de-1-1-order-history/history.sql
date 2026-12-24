SELECT o.order_id, o.amount, l.changed_at, l.status
FROM orders AS o
JOIN order_status_log AS l USING (order_id)
WHERE o.order_date = '2026-03-08'
ORDER BY l.changed_at, o.order_id;

WITH history AS (
  SELECT o.order_id, o.amount, l.status,
         ROW_NUMBER() OVER (
           PARTITION BY o.order_id
           ORDER BY l.changed_at DESC
         ) AS rn
  FROM orders AS o
  JOIN order_status_log AS l USING (order_id)
  WHERE o.order_date = '2026-03-08'
    AND l.changed_at < '2026-03-09 00:00:00'
)
SELECT order_id, status, amount
FROM history
WHERE rn = 1
ORDER BY order_id;

WITH cuts(t) AS (
  VALUES ('2026-03-09 00:00:00'),
         ('2026-03-10 00:00:00'),
         ('2026-03-12 00:00:00')
), ranked AS (
  SELECT c.t, o.order_id, o.amount, l.status,
         ROW_NUMBER() OVER (
           PARTITION BY c.t, o.order_id
           ORDER BY l.changed_at DESC
         ) AS rn
  FROM cuts AS c
  JOIN orders AS o ON o.order_date = '2026-03-08'
  JOIN order_status_log AS l
    ON l.order_id = o.order_id AND l.changed_at < c.t
)
SELECT t, COUNT(*) AS orders_seen,
       SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS rub
FROM ranked
WHERE rn = 1
GROUP BY t
ORDER BY t;
