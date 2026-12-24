from collections import Counter


def profile(unknown, partitions):
    keys = [0] * unknown + list(range(1, 65 - unknown))
    load = Counter(k % partitions for k in keys)
    return [load[p] for p in range(partitions)]


for n, p in [(0, 4), (16, 4), (32, 4), (32, 8)]:
    sizes = profile(n, p)
    print(n, p, sizes, "максимум", max(sizes))
assert profile(32, 4) == [40, 8, 8, 8]
assert profile(32, 8) == [36, 4, 4, 4, 4, 4, 4, 4]
for mb in [2, 48]:
    print("Справочник", mb, "МиБ, четыре копии", mb * 4,
          "помещается в 32 МиБ на процесс", mb <= 32)
