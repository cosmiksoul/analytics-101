from statistics import median

near = [18, 20, 22, 24, 26]
far = [32, 34, 38, 42, 60]
print("Один прогноз:", median(near + far))
print("До 3 км:", median(near))
print("От 3 км:", median(far))
km = 4.8
print("Заказ 417:", median(near) if km < 3 else median(far))
