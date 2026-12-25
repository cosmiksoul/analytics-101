import json
from pathlib import Path
from sample import split, quality, zones
from models import compare, portable, write_candidate

train, valid = split()
models, recipe = compare(train)
for name, fn in models.items():
    print(name, quality(valid, fn))
    for zone, group in zones(valid):
        print(zone, quality(group, fn))
path = Path("candidate.json")
write_candidate(path, recipe)
restored = portable(json.loads(path.read_text(encoding="utf-8")))
assert all(restored(r) == models["line"](r) for r in valid)
print(recipe["version"], restored(valid[0]))
