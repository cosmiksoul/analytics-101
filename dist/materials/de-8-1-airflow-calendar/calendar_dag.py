import pendulum
from airflow.sdk import dag, task, get_current_context
from airflow.timetables.interval import CronDataIntervalTimetable

ZONE = "Europe/Minsk"

def window(interval_end):
    end = interval_end.in_timezone(ZONE).start_of("day")
    return [end.subtract(days=1).isoformat(), end.isoformat()]

@dag(
    dag_id="shop_calendar",
    start_date=pendulum.datetime(2026, 3, 8, 6, tz=ZONE),
    schedule=CronDataIntervalTimetable("0 6 * * *", timezone=ZONE),
    catchup=False,
)
def shop_calendar():
    @task
    def bounds():
        return window(get_current_context()["data_interval_end"])

    @task
    def select_orders(period):
        start, end = map(pendulum.parse, period)
        rows = [
            (1082, "2026-03-08T10:25:42+03:00"),
            (1017, "2026-03-08T16:54:49+03:00"),
            (1068, "2026-03-08T23:38:59+03:00"),
            (2000, "2026-03-09T00:00:00+03:00"),
        ]
        return [i for i, ts in rows if start <= pendulum.parse(ts) < end]

    select_orders(bounds())

shop_dag = shop_calendar()
