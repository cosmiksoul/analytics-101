from sales import total

assert total([("cancelled", 2860), ("paid", 4460), ("paid", 2040)]) == 6500
