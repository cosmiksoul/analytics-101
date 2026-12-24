-- SQLite. В проекте время фиксированного формата YYYY-MM-DD HH:MM:SS.
-- Граница не входит в срез. Одна запись на (order_id,changed_at).
SELECT o.day, count(*) AS orders,
       sum(CASE WHEN e.status='paid' THEN 1 ELSE 0 END) AS paid,
       sum(CASE WHEN e.status='paid' THEN o.amount ELSE 0 END) AS sales
FROM orders o JOIN events e ON e.order_id=o.order_id
WHERE e.changed_at = (
  SELECT max(x.changed_at) FROM events x
  WHERE x.order_id=o.order_id AND x.changed_at < :cutoff
)
GROUP BY o.day ORDER BY o.day;
