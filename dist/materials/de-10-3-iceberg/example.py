# Каждая запись хранит значения полей 1 (день) и 2 (сумма).
files = {"a": [{1: 7, 2: 900}], "b": [{1: 8, 2: 4900}]}
manifests = {"m7": ["a"], "m8": ["b"]}
snapshots = {1: ["m7", "m8"]}
current = 1
fields = {"day": 1, "amount": 2}


def report(snapshot, column):
    return sum(row[fields[column]]
               for m in snapshots[snapshot]
               for name in manifests[m] for row in files[name])


reader = current
files["c"] = [{1: 8, 2: 9360}]
print("До фиксации", report(current, "amount"))
assert report(current, "amount") == 5800
manifests["m8b"] = ["c"]
snapshots[2] = ["m7", "m8b"]
current = 2
fields["paid_rub"] = fields.pop("amount")
print("Старый читатель", report(reader, "paid_rub"))
print("Новый читатель", report(current, "paid_rub"))
assert (report(reader, "paid_rub"), report(current, "paid_rub")) == (5800, 10260)
