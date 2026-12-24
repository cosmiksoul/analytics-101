SELECT order_day, cut_day,
       SUM(CASE WHEN status = 'paid' THEN amount ELSE 0 END) AS paid_rub
FROM stage_sales
WHERE order_day = '2026-03-08' AND cut_day = '2026-03-10'
GROUP BY order_day, cut_day;
