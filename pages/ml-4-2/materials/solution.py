import pandas as pd
from sklearn.metrics import confusion_matrix

data = pd.read_csv("alerts.csv")
b = data[data["shift"] == "B"]
tp = int(30 * 0.5)
assert tp == 20 * 0.75
fp, fn = 30 - tp, 20 - tp
tn = 250 - tp - fp - fn
table = confusion_matrix((b.minutes > 40).astype(int), b.alert, labels=[0, 1])
assert table.tolist() == [[tn, fp], [fn, tp]]
print(table)
print((tp + tn)/250, (250 - 20)/250)
