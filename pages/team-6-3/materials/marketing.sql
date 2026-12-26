-- Черновик коллеги для версии m1. Проверьте смысл результата.
SELECT channel, COUNT(*) AS paid_visits
FROM events
WHERE event = 'paid'
GROUP BY channel;
