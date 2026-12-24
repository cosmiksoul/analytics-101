import json
from datetime import timedelta
from pathlib import Path

from airflow.sdk import dag, task, Connection, get_current_context
from airflow.exceptions import AirflowFailException

def read_manifest(root, day):
    folder = Path(root) / day
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    if manifest["day"] != day or manifest["complete"] is not True:
        raise ValueError("wrong or incomplete day")
    count = manifest["rows"]
    if type(count) is not int or count < 0:
        raise ValueError("bad count")
    path = folder / "orders.json"
    rows = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(rows, list) or len(rows) != count:
        raise ValueError("wrong delivery size")
    if any(type(key) is not int for key in rows) or len(set(rows)) != count:
        raise ValueError("bad order keys")
    return {"path": str(path), "rows": count}

@dag(dag_id="shop_delivery", schedule=None, catchup=False,
     params={"day": "2026-03-08"})
def delivery():
    @task(retries=2, retry_delay=timedelta(minutes=3))
    def locate():
        from datetime import date
        params = get_current_context()["params"]
        connection = Connection.get("shop_files")
        try:
            day = date.fromisoformat(params["day"]).isoformat()
            root = connection.extra_dejson["root"]
            return read_manifest(root, day)
        except (ValueError, KeyError, TypeError) as exc:
            raise AirflowFailException("Invalid delivery") from None

    @task.branch
    def choose(meta):
        return "load" if meta["rows"] else "record_zero"

    @task
    def load(meta):
        data = json.loads(Path(meta["path"]).read_text(encoding="utf-8"))
        if len(data) != meta["rows"]:
            raise AirflowFailException("Changed delivery")
        return len(data)

    @task
    def record_zero():
        return 0

    ref = locate()
    choose(ref) >> [load(ref), record_zero()]

shop_delivery = delivery()
