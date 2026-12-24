import pendulum
from airflow.sdk import dag, task, get_current_context
from airflow.timetables.interval import CronDataIntervalTimetable

@dag(dag_id="shop_week", start_date=pendulum.datetime(2026,3,2,tz="UTC"),
     schedule=CronDataIntervalTimetable("0 0 * * *", timezone="UTC"),
     catchup=False, max_active_runs=1)
def week():
    @task
    def daily():
        values = {2:300, 3:400, 4:500, 5:600, 6:700, 7:800, 8:6500}
        start = get_current_context()["data_interval_start"].in_timezone("UTC")
        if not "2026-03-02" <= start.to_date_string() <= "2026-03-08":
            return {"day": start.to_date_string(), "in_sample": False}
        return {"day": start.to_date_string(), "amount": values[start.day]}

    daily()

week_dag = week()
