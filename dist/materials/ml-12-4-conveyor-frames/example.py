from stream import report

for step in [1, 2, 3]:
    for need in [1, 2]:
        print(step, need, report(step, need))
