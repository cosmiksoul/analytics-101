from service import choose
base = dict(id="A", km=4, unit="km", route_ms=70, zone="east")
for change, minutes, source in [
    ({"zone":"new"},38,"rule"), ({"km":None},29,"median"),
    ({"unit":"m"},29,"median"), ({"route_ms":100},35,"linear-v2"),
    ({"route_ms":101},38,"rule"), ({"route_ms":121},29,"median")
]:
    result = choose(base | change)
    assert (result["minutes"],result["source"]) == (minutes,source)
    print(change, minutes, source)
try:
    choose(base | {"id":""})
except ValueError:
    print("empty id rejected")
else:
    raise AssertionError("missing id")
