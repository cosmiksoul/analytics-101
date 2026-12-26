-- Учебные строки. Программа выполняет этот файл в пустой базе SQLite.
CREATE TABLE visits (visit_id TEXT, ticket_at TEXT, closed_at TEXT);
INSERT INTO visits VALUES
  ('Р1', '2026-05-14 18:05', '2026-05-14 18:11'),
  ('Р2', '2026-05-14 18:52', '2026-05-14 19:16'),
  ('Р3', '2026-05-14 19:10', '2026-05-14 19:19');

-- Для периода 18:00–20:00 ожидаем строки (час, визиты, среднее).
CREATE TABLE expected (hour TEXT, visits INTEGER, average_minutes REAL);
INSERT INTO expected VALUES ('18', 2, 15), ('19', 1, 9);
