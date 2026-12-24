from statistics import median

groups = [[18, 20, 22, 24, 26], [32, 34, 38, 42, 60]]
all_times = groups[0] + groups[1]
common = median(all_times)
one = sum(abs(y - common) for y in all_times)
two = 0
for group in groups:
    guess = median(group)
    two += sum(abs(y - guess) for y in group)
print("Промахи в сумме:", one, two)
print("В среднем:", one / len(all_times), two / len(all_times))
