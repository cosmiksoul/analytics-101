-- PostgreSQL 16. Минута от начала дня, номера заказов положительны.
CREATE TEMP TABLE src(id int PRIMARY KEY, updated_at int NOT NULL, status text NOT NULL);
CREATE TEMP TABLE dst (LIKE src INCLUDING ALL);
CREATE TEMP TABLE state(t int NOT NULL, k int NOT NULL);
INSERT INTO src VALUES (1082,20,'created'), (1017,100,'paid'), (1068,100,'paid');
-- Приёмник уже дошёл до первого заказа минуты 100.
INSERT INTO dst SELECT * FROM src WHERE (updated_at,id) <= (100,1017);
INSERT INTO state VALUES (100,1017);
SELECT id FROM src WHERE updated_at>100;
BEGIN;
CREATE TEMP TABLE batch ON COMMIT DROP AS
SELECT * FROM src WHERE (updated_at,id) > (SELECT t,k FROM state)
ORDER BY updated_at,id LIMIT 1;
INSERT INTO dst SELECT * FROM batch ON CONFLICT(id) DO UPDATE
SET updated_at=excluded.updated_at,status=excluded.status
WHERE dst.updated_at < excluded.updated_at;
UPDATE state SET t=b.updated_at,k=b.id FROM batch b;
COMMIT;
SELECT * FROM state;
UPDATE src SET updated_at=75,status='paid' WHERE id=1082;
SELECT id,status FROM src EXCEPT SELECT id,status FROM dst;
BEGIN;
INSERT INTO dst SELECT * FROM src WHERE updated_at >= (SELECT t-25 FROM state)
ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,status=excluded.status
WHERE dst.updated_at < excluded.updated_at;
-- Этот проход касается только истории до прежней границы. Позиция не меняется.
COMMIT;
SELECT * FROM dst ORDER BY id;
