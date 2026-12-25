import csv
from statistics import mean

def report(step=1, need=1, offset=0):
    with open("frames.csv", encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    misses, false, delay = [], [], {}
    for row in rows:
        alarm, streak = None, 0
        for i in range(offset, len(row["flags"]), step):
            streak = streak + 1 if row["flags"][i] == "1" else 0
            if streak == need:
                alarm = i * 100
                break
        if row["bad"] == "1":
            if alarm is None:
                misses.append(row["id"])
            else:
                delay[row["id"]] = alarm
        elif alarm is not None:
            false.append(row["id"])
    lag = round(mean(delay.values()), 1) if delay else None
    return misses, false, delay, lag