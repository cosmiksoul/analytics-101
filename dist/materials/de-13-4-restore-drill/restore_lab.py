"""Запускать на одноразовом PostgreSQL 16 с правами администратора, pg_dump и pg_restore в PATH."""
from pathlib import Path
from secrets import token_hex
from time import perf_counter
from tempfile import TemporaryDirectory
import os
import subprocess
import json

if os.getenv("PGHOST") not in {"localhost","127.0.0.1","::1"}:
    raise SystemExit("Укажите PGHOST локального учебного сервера")
suffix = token_hex(4)
src, dst, reader = ("lab13_" + name + "_" + suffix for name in ("src","dst","reader"))

def run(*args):
    p = subprocess.run(args, capture_output=True, encoding="utf8", errors="replace")
    if p.returncode:
        raise SystemExit(p.stderr)
    return p.stdout.strip()

def sql(db, query):
    return run("psql", "-X", "-w", "-v", "ON_ERROR_STOP=1", "-Atq", "-d", db, "-c", query)

def check(db):
    keys = sql(db, "SELECT id, day, amount FROM receipts ORDER BY id")
    totals = sql(db, f"SET ROLE {reader}; SELECT max(day), sum(sales) FROM daily")
    rights = sql(db, f"""SELECT has_table_privilege('{reader}','daily','SELECT'),
                              has_table_privilege('{reader}','receipts','SELECT')""")
    if totals != "2026-03-08|6500" or rights != "t|f":
        raise SystemExit("Нарушена сумма, дата или доступ")
    return {"rows":keys.splitlines(), "last_day_and_total":totals, "rights":rights}

with TemporaryDirectory() as d:
    archive = Path(d) / "only_our_own.dump"
    print("Учебные объекты", src, dst, reader)
    sql("postgres", f"CREATE ROLE {reader} NOLOGIN")
    sql("postgres", f"CREATE DATABASE {src} TEMPLATE template0")
    sql(src, f"""
        CREATE TABLE receipts (id int PRIMARY KEY, day date NOT NULL, amount int NOT NULL);
        INSERT INTO receipts VALUES (1068,'2026-03-08',4460),(1082,'2026-03-08',2040);
        CREATE VIEW daily AS SELECT day, sum(amount) AS sales FROM receipts GROUP BY day;
        GRANT USAGE ON SCHEMA public TO {reader};
        GRANT SELECT ON daily TO {reader};
    """)
    before = check(src)
    run("pg_dump","-w","-Fc","-d",src,"-f",str(archive))
    start = perf_counter()
    sql("postgres", f"CREATE DATABASE {dst} TEMPLATE template0")
    created = perf_counter()
    run("pg_restore","-w","--exit-on-error","-d",dst,str(archive))
    restored = perf_counter()
    after = check(dst)
    if before != after or after["rows"] != ["1068|2026-03-08|4460", "1082|2026-03-08|2040"]:
        raise SystemExit("Разошлись строки")
    end = perf_counter()
    print(json.dumps({"source":before, "copy":after, "seconds":{
        "create":round(created-start,3),"restore":round(restored-created,3),
        "verify":round(end-restored,3),"total":round(end-start,3)}},ensure_ascii=False,indent=2))
print("Базы и роль оставлены в учебном экземпляре. Временный архив закрыт.")
