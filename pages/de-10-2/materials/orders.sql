-- В новой учебной базе ClickHouse. Таблицы остаются для проверки.
CREATE TABLE de_shop_first (shop UInt16, d UInt16, id UInt64)
ENGINE = MergeTree ORDER BY (shop, d, id)
SETTINGS index_granularity = 4, index_granularity_bytes = 0;

CREATE TABLE de_day_first AS de_shop_first
ENGINE = MergeTree ORDER BY (d, shop, id)
SETTINGS index_granularity = 4, index_granularity_bytes = 0;

INSERT INTO de_shop_first
SELECT intDiv(number, 8) + 1, intDiv(number, 2) % 4 + 1, number + 1
FROM numbers(32);
INSERT INTO de_day_first SELECT * FROM de_shop_first;

SET use_query_cache = 0;
SET use_query_condition_cache = 0;
SET use_skip_indexes_on_data_read = 0;

EXPLAIN indexes = 1 SELECT sum(id) FROM de_shop_first WHERE shop = 2 AND d <= 2;
EXPLAIN indexes = 1 SELECT sum(id) FROM de_day_first WHERE shop = 2 AND d <= 2;
EXPLAIN indexes = 1 SELECT sum(id) FROM de_shop_first WHERE d = 2;
EXPLAIN indexes = 1 SELECT sum(id) FROM de_day_first WHERE d = 2;

SELECT sum(id) AS de10_shop_a FROM de_shop_first WHERE shop = 2 AND d <= 2;
SELECT sum(id) AS de10_day_a FROM de_day_first WHERE shop = 2 AND d <= 2;
SELECT sum(id) AS de10_shop_b FROM de_shop_first WHERE d = 2;
SELECT sum(id) AS de10_day_b FROM de_day_first WHERE d = 2;

-- При включённом журнале подождите, пока записи станут видны, и повторите SELECT.
SELECT event_time, query, read_rows, read_bytes, result_rows
FROM system.query_log
WHERE type = 'QueryFinish' AND query LIKE 'SELECT sum(id) AS de10%'
  AND current_database = currentDatabase()
ORDER BY event_time_microseconds DESC LIMIT 4;
