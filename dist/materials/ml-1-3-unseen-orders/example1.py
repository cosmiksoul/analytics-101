def errors(rows):
    base, model = [], []
    for km, minutes in rows:
        guess = 22 if km < 3 else 38
        base.append(abs(minutes - 29))
        model.append(abs(minutes - guess))
    return base, model

evening = [(4.8, 46), (1.8, 21), (5.1, 40),
           (2.8, 28), (3.0, 34), (2.1, 41)]
for loss in errors(evening):
    print(loss, "MAE =", round(sum(loss) / len(loss), 2))
