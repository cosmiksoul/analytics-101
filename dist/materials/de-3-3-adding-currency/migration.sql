-- PostgreSQL 16. Все таблицы временные. Запустить целиком в одном подключении.
BEGIN;
CREATE TEMP TABLE bills (
    id bigint PRIMARY KEY, cents bigint NOT NULL CHECK (cents >= 0)
);
INSERT INTO bills (id, cents) VALUES (1017,286000),(1068,446000);
COMMIT;

-- Переходная версия. Старый клиент перечисляет поля явно.
BEGIN;
ALTER TABLE bills ADD COLUMN currency text;
ALTER TABLE bills ADD CONSTRAINT known_currency
    CHECK (currency IN ('RUB','BYN')) NOT VALID;
COMMIT;
BEGIN;
INSERT INTO bills(id,cents) VALUES (1082,204000);
UPDATE bills SET currency='RUB' WHERE id IN (1017,1068) AND currency IS NULL;
SELECT id FROM bills WHERE currency IS NULL;
COMMIT;

-- Старых писателей больше нет. Получен документ по 1082.
BEGIN;
UPDATE bills SET currency='RUB' WHERE id=1082 AND currency IS NULL;
INSERT INTO bills(id,cents,currency) VALUES (9001,5000,'BYN');
ALTER TABLE bills VALIDATE CONSTRAINT known_currency;
ALTER TABLE bills ALTER COLUMN currency SET NOT NULL;
SELECT currency, SUM(cents) FROM bills GROUP BY currency ORDER BY currency;
SELECT TIMESTAMPTZ '2026-03-09 00:09:59+03' AT TIME ZONE 'UTC';
COMMIT;
