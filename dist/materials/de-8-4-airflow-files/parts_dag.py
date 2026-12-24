import json
from pathlib import Path
from airflow.sdk import dag, task, Asset, Connection, get_current_context
from airflow.exceptions import AirflowFailException

READY = Asset("shop_daily_ready")

def read_file(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

def combine(expected, results):
    parts = [r["part"] for r in results]
    if not expected or len(set(expected)) != len(expected):
        raise AirflowFailException("Empty or duplicate manifest")
    if sorted(parts) != sorted(expected):
        raise AirflowFailException("Incomplete delivery")
    return sum(r["amount"] for r in results)

@dag(dag_id="shop_parts", schedule=None, catchup=False)
def delivery():
    @task
    def discover():
        root = Path(Connection.get("shop_files").extra_dejson["root"])
        manifest = read_file(root / "2026-03-08" / "parts.json")
        names = manifest["parts"]
        if not names or any(n not in {"north","south","web"} for n in names):
            raise AirflowFailException("Unexpected manifest")
        return names

    @task
    def process(part):
        root = Path(Connection.get("shop_files").extra_dejson["root"])
        data = read_file(root / "2026-03-08" / (part + ".json"))
        if data["part"] != part or type(data["amount"]) is not int:
            raise AirflowFailException("Bad part")
        return {"part": part, "amount": data["amount"]}

    @task(outlets=[READY])
    def publish(expected, results):
        import tempfile
        total = combine(expected, list(results))
        root = Path(Connection.get("shop_files").extra_dejson["root"])
        output = root / "2026-03-08" / "daily.json"
        with tempfile.NamedTemporaryFile(mode="w", dir=output.parent,
                                         encoding="utf-8", delete=False) as tmp:
            json.dump({"day": "2026-03-08", "amount": total}, tmp)
        Path(tmp.name).replace(output)
        return total

    parts = discover()
    publish(parts, process.expand(part=parts))

shop_parts = delivery()

@dag(dag_id="shop_consumer", schedule=[READY], catchup=False)
def reader():
    @task
    def read_total():
        root = Path(Connection.get("shop_files").extra_dejson["root"])
        return read_file(root / "2026-03-08" / "daily.json")["amount"]
    read_total()

shop_consumer = reader()
