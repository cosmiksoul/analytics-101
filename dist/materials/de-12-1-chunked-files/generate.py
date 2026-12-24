import csv
import random
import tracemalloc
from pathlib import Path
from tempfile import TemporaryDirectory
from example import summary

# Сначала по одной покупке на клиента. Половину остальных отдаём первому.
def generate(n=10000, clients=500, seed=23):
    randomizer = random.Random(seed)
    for order in range(1, n + 1):
        if order <= clients:
            buyer = order
        elif (order - clients) % 2:
            buyer = 1
        else:
            buyer = randomizer.randint(2, clients)
        yield order, buyer, randomizer.randint(50, 400)


def reader(path):
    with path.open(encoding="ascii", newline="") as stream:
        for _, buyer, value in csv.reader(stream):
            yield int(buyer), int(value)


with TemporaryDirectory() as folder:
    path = Path(folder) / "receipts.csv"
    with path.open("w", encoding="ascii", newline="") as out:
        csv.writer(out).writerows(generate())
    for portion in (1000, 2000):
        tracemalloc.start()
        result = summary(reader(path), portion)
        peak = tracemalloc.get_traced_memory()[1]
        tracemalloc.stop()
        print(portion, result, "peak bytes", peak)
        assert result[:3] == (sum(x[2] for x in generate()), 10000, 500)
