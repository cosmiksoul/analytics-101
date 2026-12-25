from compare import compare

for device in "ABCD":
    total, errors = compare("device", device)
    print(device, total, [total - len(e) for e in errors.values()])
