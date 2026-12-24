-- T-SQL, SQL Server. Учебный пример для пустого сеанса.
-- Обработчик в одном приложении. Триггера здесь нет.
CREATE TABLE #Orders(id int PRIMARY KEY, status varchar(20) NOT NULL);
CREATE TABLE #History(id int, was varchar(20), next_status varchar(20)
  CHECK(next_status IN ('paid','cancelled')));
INSERT INTO #Orders VALUES (1017,'paid'),(1082,'paid');
DECLARE @status varchar(20)='returned';
DECLARE @changes TABLE(id int, was varchar(20), next_status varchar(20));
BEGIN TRY
    BEGIN TRANSACTION;
    UPDATE #Orders SET status=@status
    OUTPUT inserted.id, deleted.status, inserted.status INTO @changes
    WHERE id=1017 AND status<>@status;
    INSERT INTO #History SELECT id,was,next_status FROM @changes;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    SELECT ERROR_MESSAGE() AS reason;
    SELECT * FROM #Orders ORDER BY id;
    THROW;
END CATCH;
