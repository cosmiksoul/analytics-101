-- PostgreSQL 16, одно подключение. История только для обновлений статуса.
CREATE TEMP TABLE orders(id integer PRIMARY KEY, status text NOT NULL);
INSERT INTO orders VALUES (1017,'created'),(1082,'created');
CREATE TEMP TABLE history(
    event_id bigint GENERATED ALWAYS AS IDENTITY,
    id integer, was text, now text CHECK(now IN ('paid','cancelled'))
);
CREATE FUNCTION pg_temp.log_status() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO pg_temp.history(id,was,now) VALUES(NEW.id,OLD.status,NEW.status);
    RETURN NEW;
END $$;
CREATE TRIGGER log_status AFTER UPDATE OF status ON orders
FOR EACH ROW WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION pg_temp.log_status();

UPDATE orders SET status='paid' WHERE id=1017;
UPDATE orders SET status='paid' WHERE id=1017;
UPDATE orders SET status='paid' WHERE id=1082;
DO $$
BEGIN
    UPDATE orders SET status='returned' WHERE id=1017;
    RAISE EXCEPTION 'Expected check_violation';
EXCEPTION WHEN check_violation THEN
    RAISE NOTICE 'Rejected by history';
END $$;
SELECT * FROM orders ORDER BY id;
UPDATE orders SET status='cancelled' WHERE status='paid';
SELECT id,was,now FROM history ORDER BY event_id;
