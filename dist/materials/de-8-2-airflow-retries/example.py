def run(events):
    log = []
    for attempt, event in enumerate(events[:3]):
        time = f"06:{3 * attempt:02}"
        if event == "timeout":
            log.append((time, "retry" if attempt < 2 else "failed"))
            continue
        expected, keys = event
        if len(keys) != expected or len(set(keys)) != expected:
            log.append((time, "invalid"))
        else:
            log.append((time, "load" if keys else "record_zero"))
        break
    print(log)
    return log[-1][1]

assert run(["timeout", (3,[1082,1017,1068])]) == "load"
assert run([(3,[1082,1017])]) == "invalid"
assert run([(0,[])]) == "record_zero"
assert run(["timeout"] * 3) == "failed"
assert run(["timeout", (2,[1082,1082])]) == "invalid"
