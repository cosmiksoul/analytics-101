import pendulum
from airflow.timetables.base import TimeRestriction
from calendar_dag import shop_dag, window, ZONE

assert shop_dag.dag_id == "shop_calendar"
assert set(shop_dag.task_ids) == {"bounds", "select_orders"}
assert shop_dag.get_task("select_orders").upstream_task_ids == {"bounds"}
start = pendulum.datetime(2026, 3, 8, 6, tz=ZONE)
info = shop_dag.timetable.next_dagrun_info(
    last_automated_data_interval=None,
    restriction=TimeRestriction(earliest=start, latest=None, catchup=True),
)
assert info.data_interval.start == start
assert info.data_interval.end == start.add(days=1)
assert info.run_after == info.data_interval.end
period = window(info.data_interval.end)
assert period == ["2026-03-08T00:00:00+03:00", "2026-03-09T00:00:00+03:00"]
assert shop_dag.get_task("select_orders").python_callable(period) == [1082, 1017, 1068]
print(shop_dag.dag_id, *period)
