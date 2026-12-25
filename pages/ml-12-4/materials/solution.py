from stream import report

for offset in range(3):
    print(offset, report(step=3, need=1, offset=offset))
