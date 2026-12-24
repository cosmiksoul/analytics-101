BEGIN;
CREATE TEMP TABLE product(id integer PRIMARY KEY, name text, colour text);
CREATE TEMP TABLE card(id integer PRIMARY KEY, attrs jsonb NOT NULL);
CREATE TEMP TABLE edge(src integer, dst integer, PRIMARY KEY(src, dst));
INSERT INTO product VALUES
  (1, 'Воронка', 'белый'), (2, 'Фильтры', 'белый'),
  (3, 'Кувшин', 'синий'), (4, 'Чайник', 'белый');
INSERT INTO card
SELECT id, jsonb_build_object('name', name, 'colour', colour) FROM product;
INSERT INTO edge VALUES (1,2),(1,3),(2,4),(3,4),(4,1);
CREATE INDEX ON card USING gin(attrs);
CREATE INDEX ON product(colour);

SELECT id FROM product WHERE colour = 'белый' ORDER BY id;
SELECT id FROM card WHERE attrs @> '{"colour":"белый"}'::jsonb ORDER BY id;

WITH RECURSIVE walk(id, depth) AS (
    SELECT 1, 0
    UNION
    SELECT e.dst, w.depth + 1 FROM walk w JOIN edge e ON e.src=w.id
    WHERE w.depth < 2
)
SELECT id, min(depth) AS steps FROM walk WHERE id <> 1 GROUP BY id ORDER BY id;
ROLLBACK;
