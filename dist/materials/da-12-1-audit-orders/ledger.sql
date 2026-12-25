WITH unique_events AS (
  SELECT DISTINCT order_id, user_id, amount, version, status
  FROM events
),
ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY order_id ORDER BY version DESC
  ) AS rn
  FROM unique_events
)
SELECT v.week, COUNT(*) AS orders, SUM(r.amount) AS revenue
FROM ranked AS r
JOIN visitors AS v ON v.user_id = r.user_id
WHERE rn = 1 AND status = 'paid'
GROUP BY v.week
ORDER BY v.week;
