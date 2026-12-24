from collections import Counter
from pyspark.sql import SparkSession, functions as F


def metrics(node):
    items = node.metrics().iterator()
    while items.hasNext():
        item = items.next()
        if item._1() in ("shuffleRecordsWritten", "shuffleBytesWritten", "dataSize"):
            print("metric", node.nodeName(), item._1(), item._2().value())
    children = node.children().iterator()
    while children.hasNext():
        metrics(children.next())


spark = (SparkSession.builder.master("local[2]").appName("de-join")
         .config("spark.ui.enabled", "false")
         .config("spark.ui.showConsoleProgress", "false")
         .config("spark.driver.host", "127.0.0.1")
         .config("spark.sql.shuffle.partitions", "4")
         .config("spark.sql.adaptive.enabled", "false")
         .config("spark.sql.autoBroadcastJoinThreshold", "-1")
         .getOrCreate())
try:
    print("Spark", spark.version)
    orders = spark.range(64, numPartitions=4).selectExpr(
        "id", "IF(id % 2 = 0, 0L, (id + 1) DIV 2) AS code")
    ref = spark.range(33, numPartitions=2).selectExpr(
        "id AS code", "concat('zone-', id) AS zone")
    profile = orders.groupBy("code").count().orderBy(F.desc("count"), "code")
    print("top", profile.limit(3).collect())
    sizes = Counter(r[0] for r in orders.repartition(4, "code")
                    .select(F.spark_partition_id()).collect())
    print("rows by partition", [sizes[i] for i in range(4)])
    results = []
    for name, right in [("sort", ref), ("broadcast", F.broadcast(ref))]:
        print("---", name)
        result = orders.join(right, "code", "left").select("id", "code", "zone")
        result.explain()
        rows = Counter(tuple(row) for row in result.collect())
        print("rows", sum(rows.values()))
        results.append(rows)
        metrics(result._jdf.queryExecution().executedPlan())
    assert results[0] == results[1] and sum(results[0].values()) == 64
    assert sum(n for (_, k, z), n in results[0].items() if k == 0 and z == "zone-0") == 32
finally:
    spark.stop()
