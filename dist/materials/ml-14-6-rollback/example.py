from pathlib import Path
from tempfile import TemporaryDirectory
from release import setup, current, apply, publish, switch

with TemporaryDirectory() as name:
    folder = Path(name)
    setup(folder)
    for data in ("bad.csv", "good.csv", "good.csv"):
        status = publish(folder, data)
        print(status, apply(current(folder), 4000),
              len(list(folder.glob("*.json"))))
    switch(folder, "v1")
    print("back", apply(current(folder), 4000))
