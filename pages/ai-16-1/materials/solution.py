from evaluate import measure

summary, rows = measure("dev", "base")
for r in rows:
    if r["id"] in {"D7", "D8", "D11"}:
        print(r["id"], r["actual"])
print("Итог", summary["correct"], "из", summary["cases"])
print("Уточнения и передача", summary["unresolved"])

# По заказу 72 в D7 ещё нет факта, нужна сверка. В D8 чужой заказ закрыт. В D11 возвращается K1 без нового исполнения. Итог словаря — 9 из 12. Пять уточнений и передач превышают предел 30%. Выпуск не проходит и по качеству.
