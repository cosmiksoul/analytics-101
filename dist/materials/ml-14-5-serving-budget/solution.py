from bench import queue
import csv, math

with open("measure.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        p, t = queue(int(r["batch"]), int(r["ms"]), gap=8)
        cost = math.ceil(t/100)*float(r["price"])
        ok = (p<=30 and cost<=18 and int(r["memory"])<=700
              and float(r["mae"])<=4.25 and float(r["rare"])<=9)
        print(r["mode"], r["batch"], p, round(cost,2), ok)
