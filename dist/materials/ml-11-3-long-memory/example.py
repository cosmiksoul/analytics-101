from nextword import run

truth, predictions, vocab = run()
print("Ответ", truth)
for name, pred in predictions.items():
    print(name, pred)
    print(sum(a == b for a, b in zip(truth, pred)), "/", len(truth))
