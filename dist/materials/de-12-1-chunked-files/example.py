from contextlib import ExitStack
from heapq import merge
from itertools import groupby, islice
from pathlib import Path
from tempfile import TemporaryDirectory


def summary(source, portion, max_runs=16):
    if portion < 1:
        raise ValueError("Нужен положительный размер порции")
    total = count = 0
    it = iter(source)
    with TemporaryDirectory() as tmp, ExitStack() as stack:
        runs = []
        while chunk := list(islice(it, portion)):
            if len(runs) == max_runs:
                raise ValueError("Нужен ещё один проход слияния")
            count += len(chunk)
            total += sum(amount for _, amount in chunk)
            path = Path(tmp) / f"{len(runs)}.txt"
            with path.open("w", encoding="ascii") as out:
                for buyer in sorted({b for b, _ in chunk}):
                    print(buyer, file=out)
            runs.append(path)
            del chunk
        inputs = [map(int, stack.enter_context(p.open(encoding="ascii")))
                  for p in runs]
        unique = sum(1 for _ in groupby(merge(*inputs)))
        return total, count, unique, len(runs)


if __name__ == "__main__":
    amounts = [120, 240, 60, 300, 180, 60, 300]
    buyers = [3, 1, 3, 2, 4, 1, 2]
    for n, ids in [(2, buyers), (3, buyers), (4, buyers), (3, range(1, 8))]:
        total, count, unique, runs = summary(zip(ids, amounts), n)
        print(n, "файлов", runs, "среднее", total / count, "покупателей", unique)
        assert (total, count, unique) == (sum(amounts), 7, len(set(ids)))
    assert summary([], 3) == (0, 0, 0, 0)
