import dagster as dg

days = dg.DailyPartitionsDefinition(start_date="2026-03-07", end_date="2026-03-10")
source = {
    "2026-03-07": {"north": 300, "web": 200},
    "2026-03-08": {"north": 2040, "south": 0, "web": 4460},
    "2026-03-09": {"web": 700},
}
expected = {"2026-03-07": 500, "2026-03-08": 6500, "2026-03-09": 700}

@dg.asset(partitions_def=days)
def parts(context: dg.AssetExecutionContext):
    return source[context.partition_key]

@dg.asset(partitions_def=days)
def checked(parts):
    if any(type(v) is not int or v < 0 for v in parts.values()):
        raise ValueError("Bad amount")
    return dict(parts)

@dg.asset(partitions_def=days)
def sales_daily(checked):
    return sum(checked.values())

@dg.asset_check(asset=sales_daily, blocking=True)
def total_matches(context: dg.AssetCheckExecutionContext, sales_daily):
    day = context.run.tags["dagster/partition"]
    return dg.AssetCheckResult(passed=sales_daily == expected[day])

assets = [parts, checked, sales_daily, total_matches]
defs = dg.Definitions(assets=[parts,checked,sales_daily], asset_checks=[total_matches])

if __name__ == "__main__":
    day = "2026-03-08"
    result = dg.materialize_to_memory(assets, partition_key=day)
    assert result.success and result.output_for_node("sales_daily") == 6500
    print(day, result.output_for_node("sales_daily"))
    source[day]["web"] = 446
    bad = dg.materialize_to_memory(assets, partition_key=day, raise_on_error=False)
    assert not bad.success
    assert any(not e.passed for e in bad.get_asset_check_evaluations())
    print("mismatch detected")
