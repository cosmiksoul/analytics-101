from pathlib import Path
from tempfile import TemporaryDirectory
import duckdb

db = duckdb.connect()
db.execute("SET threads = 1")
db.execute("""
    CREATE TABLE orders AS
    SELECT i * 28 // 8192 + 1 AS d, i + 1 AS id,
           100 + i % 503 AS amount, i % 700 AS buyer
    FROM range(8192) AS t(i)
""")
print("DuckDB", duckdb.__version__)
print("file,query,file_bytes,groups,chunk_bytes,rows")
with TemporaryDirectory() as folder:
    ref = {}
    plans = []
    for name, order in [("week.csv", "id"), ("week.parquet", "id"),
                        ("mix.parquet", "id % 4, id")]:
        path = (Path(folder) / name).as_posix().replace("'", "''")
        csv = name.endswith("csv")
        options = "FORMAT CSV, HEADER" if csv else (
            "FORMAT PARQUET, ROW_GROUP_SIZE 2048, COMPRESSION ZSTD")
        db.execute(f"COPY (SELECT * FROM orders ORDER BY {order}) "
                   f"TO '{path}' ({options})")
        reader = "read_csv_auto" if csv else "read_parquet"
        for case, cols, filt in [("all", "*", ""), ("two", "d,amount", ""),
                                ("week", "d,amount", "WHERE d>=8 AND d<15")]:
            sql = f"SELECT {cols} FROM {reader}('{path}') {filt}"
            plan = db.execute("EXPLAIN ANALYZE " + sql).fetchone()[1]
            plans.append(f"{name} / {case}\n" + plan.replace(path, name))
            result = sorted(db.execute(sql).fetchall())
            assert result == ref.setdefault(case, result)
            groups = size = "-"
            if not csv:
                bound = ("AND stats_max::INT >= 8 AND stats_min::INT < 15"
                         if filt else "")
                fields = "" if cols == "*" else "AND path_in_schema IN ('d','amount')"
                groups, size = db.execute(f"""
                    WITH m AS (SELECT * FROM parquet_metadata('{path}'))
                    SELECT count(DISTINCT row_group_id), sum(total_compressed_size)
                    FROM m WHERE row_group_id IN (
                        SELECT row_group_id FROM m WHERE path_in_schema='d' {bound}
                    ) {fields}""").fetchone()
                assert groups == (1 if filt and name == "week.parquet" else 4)
            print(name, case, (Path(folder)/name).stat().st_size,
                  groups, size, len(result), sep=",")
    if __import__("sys").argv[1:] == ["--plans"]:
        print("\n".join(plans))
