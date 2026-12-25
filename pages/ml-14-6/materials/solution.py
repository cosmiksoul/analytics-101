from pathlib import Path
from tempfile import TemporaryDirectory
from release import setup, current, apply, publish, switch
with TemporaryDirectory() as name:
    d = Path(name)
    setup(d)
    old = current(d)
    def snapshot():
        return {p.name:p.read_bytes() for p in d.glob("*.json")}
    assert publish(d,"good.csv") == "v2"
    before = snapshot()
    assert publish(d,"good.csv") == "v2" and before == snapshot()
    mixed = old | {"scale": current(d)["scale"]}
    print("mixed", apply(mixed,4000))
    switch(d,"v1")
    assert current(d) == old
    print([apply(current(d),m) for m in (2000,4000)])
