events = [
    (1082, "created"), (1082, "paid"),
    (1017, "created"), (1017, "paid"),
    (1068, "created"), (1068, "paid"), (1017, "cancelled"),
]


def distribute(partitions, consumers, key):
    logs = [[] for _ in range(partitions)]
    load = [0] * consumers
    for seq, (order, state) in enumerate(events):
        p = key(seq, order) % partitions
        logs[p].append((order, state))
        load[p % consumers] += 1
    return logs, load


if __name__ == "__main__":
    by_id = lambda seq, order: order
    logs, load = distribute(2, 2, by_id)
    for p, log in enumerate(logs):
        print(p, [f"{k}:{s}" for k, s in log])
    for group, offsets in [("sales", [2, 1]), ("audit", [0, 0])]:
        lag = [len(log) - pos for log, pos in zip(logs, offsets)]
        print(group, lag, "всего", sum(lag))
    for p, c, key in [(2, 3, by_id), (3, 3, by_id),
                      (2, 2, lambda seq, order: 0),
                      (2, 2, lambda seq, order: seq)]:
        print(p, c, distribute(p, c, key)[1])
    assert load == [4, 3]
    assert [s for k, s in logs[1]] == ["created", "paid", "cancelled"]
    assert distribute(3, 3, by_id)[1] == [5, 0, 2]
