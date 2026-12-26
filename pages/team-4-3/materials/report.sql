SELECT strftime('%H', ticket_at) AS hour,
       COUNT(*) AS visits,
       AVG(ROUND((julianday(closed_at) - julianday(ticket_at)) * 1440)) AS average_minutes
FROM visits
WHERE ticket_at >= :start AND ticket_at < :end GROUP BY hour;
