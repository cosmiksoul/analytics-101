-- SQLite. В таблице visits лежит river-v2.csv.
WITH durations AS (
  SELECT substr(ticket_at, 12, 2) AS hour,
         (unixepoch(closed_at) - unixepoch(ticket_at)) / 60.0 AS minutes
  FROM visits
  WHERE point_id = 'R'
    AND ticket_at >= '2026-03-02 00:00:00'
    AND ticket_at <  '2026-03-09 00:00:00'
    AND substr(ticket_at, 12, 5) >= '16:00'
    AND substr(ticket_at, 12, 5) <  '21:00'
    AND closed_at IS NOT NULL AND closed_at >= ticket_at
)
SELECT hour, COUNT(*) AS visits, SUM(minutes) AS total_minutes,
       ROUND(AVG(minutes), 1) AS mean_minutes
FROM durations
GROUP BY hour
ORDER BY hour;
