\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE de13_owner NOLOGIN;
CREATE ROLE de13_loader NOLOGIN;
CREATE ROLE de13_reader NOLOGIN INHERIT;
CREATE ROLE de13_support NOLOGIN;
CREATE SCHEMA de13 AUTHORIZATION de13_owner;
SET LOCAL ROLE de13_owner;
CREATE TABLE de13.receipt (
  id integer PRIMARY KEY,
  day date NOT NULL,
  customer_code text NOT NULL,
  amount integer NOT NULL
);
CREATE VIEW de13.daily AS
  SELECT day, count(*) AS paid, sum(amount) AS sales
  FROM de13.receipt GROUP BY day;
REVOKE ALL ON SCHEMA de13 FROM PUBLIC;
REVOKE ALL ON de13.receipt, de13.daily FROM PUBLIC;
GRANT USAGE ON SCHEMA de13 TO de13_loader, de13_reader;
GRANT INSERT ON de13.receipt TO de13_loader;
GRANT SELECT ON de13.daily TO de13_reader;
GRANT SELECT ON de13.receipt TO de13_support;
RESET ROLE;
SET LOCAL ROLE de13_loader;
INSERT INTO de13.receipt VALUES
  (1068,'2026-03-08','A',4460),(1082,'2026-03-08','B',2040);
DO $$
BEGIN
  BEGIN
    PERFORM * FROM de13.receipt;
    RAISE EXCEPTION 'Loader can read the source';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'OK loader read denied';
  END;
END $$;
RESET ROLE;
GRANT de13_support TO de13_reader WITH INHERIT TRUE;
REVOKE SELECT ON de13.receipt FROM de13_reader;
SET LOCAL ROLE de13_reader;
SELECT current_user, count(*) AS visible_before FROM de13.receipt;
RESET ROLE;
REVOKE de13_support FROM de13_reader;
SET LOCAL ROLE de13_reader;
SELECT current_user, * FROM de13.daily;
DO $$
BEGIN
  IF (SELECT sales FROM de13.daily WHERE day = '2026-03-08') IS DISTINCT FROM 6500 THEN
    RAISE EXCEPTION 'Wrong total';
  END IF;
  BEGIN
    PERFORM * FROM de13.receipt;
    RAISE EXCEPTION 'Reader can read the source';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'OK reader source denied';
  END;
  BEGIN
    INSERT INTO de13.receipt VALUES (0,'2026-03-08','X',0);
    RAISE EXCEPTION 'Reader can write';
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE NOTICE 'OK reader insert denied';
  END;
END $$;
RESET ROLE;
ROLLBACK;
