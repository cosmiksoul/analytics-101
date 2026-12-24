DAY = 86400
sales = [60, 150, 310, 590]  # секунды после полуночи


def replay(times, interval):
    done = 0
    delays = []
    for t in times:
        if interval:
            # Продажа в точности на границе уйдёт в следующую порцию.
            done = (t // interval + 1) * interval + 10
        else:
            done = max(t, done) + 2
        delays.append(done - t)
    starts = DAY // interval if interval else 1
    return starts, delays


for times, mode, deadline in [
    (sales, DAY, 90000), (sales, 300, 310), (sales, 300, 30),
    (sales, 0, 30), ([60] * 4, 0, 5)
]:
    starts, delays = replay(times, mode)
    print(mode or "поток", starts, delays,
          "просрочено", sum(d > deadline for d in delays))

assert replay(sales, 300) == (288, [250, 160, 300, 20])
assert replay([60] * 4, 0) == (1, [2, 4, 6, 8])
assert replay(sales, DAY)[1][0] == 86350
