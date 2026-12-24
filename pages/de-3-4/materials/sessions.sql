-- PostgreSQL 16. Выполняйте блоки вручную в двух окнах ОТДЕЛЬНОЙ пустой учебной БД.
-- Шаг 1. Окно A. Таблицы общие и останутся в учебной БД.
BEGIN;
CREATE SCHEMA de34;
CREATE TABLE de34.stock(sku int PRIMARY KEY, qty int NOT NULL CHECK(qty >= 0));
CREATE TABLE de34.reservations(order_id int PRIMARY KEY, sku int REFERENCES de34.stock(sku));
INSERT INTO de34.stock VALUES (31,1);
COMMIT;

-- Шаг 2. Окно A.
BEGIN ISOLATION LEVEL READ COMMITTED;
SELECT qty FROM de34.stock WHERE sku=31;

-- Шаг 3. Окно B.
BEGIN ISOLATION LEVEL READ COMMITTED;
SELECT qty FROM de34.stock WHERE sku=31;

-- Шаг 4. Окно A. Не фиксируйте сразу.
WITH taken AS (
    UPDATE de34.stock SET qty=qty-1
    WHERE sku=31 AND qty>=1 RETURNING sku
)
INSERT INTO de34.reservations SELECT 9001,sku FROM taken RETURNING order_id;

-- Шаг 5. Окно B. Ждём, в это время возвращаемся в A.
WITH taken AS (
    UPDATE de34.stock SET qty=qty-1
    WHERE sku=31 AND qty>=1 RETURNING sku
)
INSERT INTO de34.reservations SELECT 9002,sku FROM taken RETURNING order_id;

-- Шаг 6. Окно A. В другом опыте замените на ROLLBACK.
COMMIT;

-- Шаг 7. Окно B. Дождитесь ответа. При ошибке выполните ROLLBACK вместо COMMIT.
COMMIT;

-- Шаг 8. Любое окно.
SELECT qty, (SELECT COUNT(*) FROM de34.reservations WHERE sku=31) AS held
FROM de34.stock WHERE sku=31;
SELECT * FROM de34.reservations;
