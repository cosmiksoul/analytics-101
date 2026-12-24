-- SQL Server 2022. Выполнять в отдельном новом сеансе учебной базы.
-- Модель одной попытки. Проверяем строки приёмников и исходный текст.
DECLARE @raw TABLE(line_no int PRIMARY KEY, id int, amount_text nvarchar(20));
DECLARE @stage TABLE(line_no int PRIMARY KEY, id int, amount int);
DECLARE @reject TABLE(line_no int PRIMARY KEY, id int, amount_text nvarchar(20));
INSERT INTO @raw VALUES (1,1017,N'2860'),(2,1082,N'2040'),(3,1068,N'446O');
-- Имитация записанного результата двух выходов потока данных.
INSERT INTO @stage VALUES (1,1017,2860),(2,1082,2040);
INSERT INTO @reject VALUES (3,1068,N'446O');

SELECT line_no,id,amount_text FROM @raw
WHERE TRY_CONVERT(int,amount_text) IS NULL;

SELECT
  (SELECT COUNT(*) FROM @raw) AS incoming,
  (SELECT COUNT(*) FROM @stage) AS accepted,
  (SELECT COUNT(*) FROM @reject) AS rejected,
  (SELECT SUM(CAST(amount AS bigint)) FROM @stage) AS staged_total;

-- Код результата для переменной BatchOK. В этом комплекте ожидается 0.
SELECT CASE WHEN (SELECT COUNT(*) FROM @raw)=3
  AND (SELECT COUNT(*) FROM @stage)=3
  AND (SELECT COUNT(DISTINCT id) FROM @stage)=3
  AND (SELECT SUM(CAST(amount AS bigint)) FROM @stage)=9360
  AND NOT EXISTS (SELECT 1 FROM @reject)
  AND NOT EXISTS (
      SELECT line_no,id,TRY_CONVERT(int,amount_text) FROM @raw
      EXCEPT SELECT line_no,id,amount FROM @stage
  )
THEN 1 ELSE 0 END AS BatchOK;
