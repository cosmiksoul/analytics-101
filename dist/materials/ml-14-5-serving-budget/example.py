from bench import plans

for mode, batch, p95, mae, rare, memory, cost in plans():
    if (p95 <= 30 and mae <= 4.25 and rare <= 9
            and memory <= 700 and cost <= 10):
        print(mode, batch, p95, round(cost, 2), memory)
