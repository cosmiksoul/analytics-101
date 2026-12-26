SELECT COUNT(*) AS visits,
       SUM(ROUND((julianday(closed_at) - julianday(ticket_at)) * 1440)) AS minutes,
       AVG(ROUND((julianday(closed_at) - julianday(ticket_at)) * 1440)) AS average_minutes
FROM visits
WHERE point_id = :point
  AND ticket_at >= :start AND ticket_at < :end;
