import io
import json
import logging

marker = "marker@example.invalid"
stream = io.StringIO()
logger = logging.getLogger("course.payment")
logger.setLevel(logging.INFO)
logger.propagate = False
logger.addHandler(logging.StreamHandler(stream))

for run, row in [("r41", {"email": marker, "amount": "4460"}),
                 ("r42", {"email": marker, "amount": marker})]:
    try:
        int(row["amount"])
    except (TypeError, ValueError):
        result = "invalid_amount"
    else:
        result = "ok"
    event = {"run": run, "stage": "amount", "result": result}
    logger.info("%s", json.dumps(event))

text = stream.getvalue()
events = [json.loads(line) for line in text.splitlines()]
assert marker not in text
assert all(set(e) == {"run", "stage", "result"} for e in events)
assert [(e["run"], e["result"]) for e in events] == [
    ("r41", "ok"), ("r42", "invalid_amount")]
print(text, end="")
