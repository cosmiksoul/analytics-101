from datetime import datetime

start = datetime.fromisoformat("2026-03-05T18:10")
finish = datetime.fromisoformat("2026-03-05T18:56")
minutes = (finish - start).total_seconds() / 60
print("В пути, мин:", minutes)
print("Дольше 40 минут:", minutes > 40)
print("После 18:15 осталось, мин:", minutes - 5)
