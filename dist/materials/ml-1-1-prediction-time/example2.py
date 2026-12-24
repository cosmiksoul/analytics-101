fields = [
    ("route_km", "18:08"), ("parcels", "18:10"),
    ("traffic", "18:12"), ("gps_km", "18:15"),
    ("actual_km", "18:57"),
]
for at in ("18:10", "18:15"):
    known = [name for name, ready in fields if ready <= at]
    print(at, *known)
