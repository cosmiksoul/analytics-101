SELECT (SELECT count(*) FROM orders) AS orders, (SELECT count(*) FROM order_status_log) AS events;
