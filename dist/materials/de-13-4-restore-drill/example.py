failure = 20
for covered, replay in [(0, 0), (17, 6), (17, 12)]:
    gap = failure - covered
    outage = 4 + 12 + replay + 6
    print("Разрыв", gap, "перерыв", outage,
          "RPO", gap <= 5, "RTO", outage <= 30)
    assert (gap, outage) in [(20, 22), (3, 28), (3, 34)]
