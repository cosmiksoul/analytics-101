import pandas as pd
from sklearn.metrics import confusion_matrix

data = pd.read_csv("alerts.csv")
a = data[data["shift"] == "A"]
fact = (a.minutes > 40).astype(int)
alert = a.alert
table = confusion_matrix(fact, alert, labels=[0, 1])
tn, fp, fn, tp = table.ravel()

def ratio(num, den):
    return num / den if den else None

print(table)
print("accuracy", ratio(tp + tn, len(a)))
print("precision", ratio(tp, tp + fp))
print("recall", ratio(tp, tp + fn))
