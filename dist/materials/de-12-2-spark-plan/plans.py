from pathlib import Path
from tempfile import TemporaryDirectory

import duckdb
from pyspark.sql import SparkSession, functions as F


def metrics(plan):
    # Диагностика для классического PySpark 4.0.3, внутренний интерфейс JVM.
    items = plan.metrics().iterator()
    while items.hasNext():
        item = items.next()
        if item._1() in ("shuffleBytesWritten", "shuffleRecordsWritten"):
            print("metric", item._1(), item._2().value())
    nodes = plan.children().iterator()
    while nodes.hasNext():
        metrics(nodes.next())


with TemporaryDirectory() as work:
    spark = (SparkSession.builder.master("local[2]").appName("de-plans")
             .config("spark.ui.enabled", "false")
             .config("spark.ui.showConsoleProgress", "false")
             .config("spark.driver.host", "127.0.0.1")
             .config("spark.sql.adaptive.enabled", "false")
             .config("spark.sql.shuffle.partitions", "2")
             .config("spark.sql.warehouse.dir", Path(work).as_uri())
             .getOrCreate())
    try:
        print("Spark", spark.version, "DuckDB", duckdb.__version__)
        frame = spark.range(12, numPartitions=3).selectExpr(
            "id % 2 as shop", "id % 4 + 1 as d", "10*(id+1) as amount",
            "concat('note', id) AS note")
        a = frame.filter("d <= 3").select("shop", "amount")
        b = frame.select("amount", "shop", "d").filter("d <= 3")
        db = duckdb.connect()
        db.execute("""CREATE VIEW orders AS SELECT i%2 AS shop, i%4+1 AS d,
                      10*(i+1) AS amount FROM range(12) t(i)""")
        for name, data, keys in [("filter-first", a, ["shop"]),
                                 ("project-first", b, ["shop"]),
                                 ("daily", b, ["shop", "d"])]:
            print("---", name)
            q = data.groupBy(*keys).agg(F.sum("amount").alias("total"))
            q.explain(extended=True)
            result = sorted(tuple(row) for row in q.collect())
            fields = ",".join(keys)
            expected = db.execute(f"SELECT {fields},sum(amount) FROM orders "
                                  f"WHERE d<=3 GROUP BY {fields}").fetchall()
            assert result == sorted(expected)
            print("result", result)
            metrics(q._jdf.queryExecution().executedPlan())
            # Отдельное действие записи с пустым приёмником, без файла Hadoop.
            q.write.format("noop").mode("overwrite").save()
    finally:
        spark.stop()
