from statistics import mean

rows = [(2.6, 32), (3.4, 30), (1.9, 27), (4.1, 43)]
base = [abs(y - 29) for km, y in rows]
model = [abs(y - (22 if km < 3 else 38)) for km, y in rows]
print("По заказам:", base, model)
print("MAE:", mean(base), mean(model))
print("Заменить правило:", mean(model) < mean(base))
