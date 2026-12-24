"""Простая поставка в SQLite, проверка исходного журнала и приёмка."""
from pathlib import Path
from collections import Counter
import csv, sqlite3

BASE = Path(__file__).resolve().parent
VERSIONS = ("09","10","12")

def records(name):
    with (BASE / name).open(encoding="utf8", newline="") as source:
        return list(csv.reader(source))[1:]

def reference(cut):
    return sorted((day,int(n),int(count),int(sales))
                  for k,day,n,count,sales in records("expected.csv") if k == cut)

def validate(cut, broken=False):
    if cut not in VERSIONS or (broken and cut!="12"):
        raise ValueError("Срез должен быть 09, 10 или 12. Дефект задан для 12.")
    orders = [(int(i), day, int(a)) for i, day, a in records("orders.csv")]
    events = [(int(i), s, t) for i, s, t in records("incident.csv" if broken else f"events-{cut}.csv")]
    keys = Counter((i,t) for i,_,t in events)
    repeated = sorted(i for (i,t), n in keys.items() if n>1)
    expected = Counter((int(i), t) for k,i,t in records("manifest.csv") if k==cut)
    missing = sorted(i for i,t in (expected-keys))
    ids = {i for i,_,_ in orders}
    if repeated or missing or keys != expected:
        raise ValueError(f"дубли {repeated}, пропуски {missing}")
    if len(ids)!=len(orders) or ids!={i for i,_,_ in events}:
        raise ValueError("несовпадение заказов и истории")
    for i,status,t in events:
        if t>=f"2026-03-{cut} 00:00:00" or status not in {"created","paid","cancelled"}:
            raise ValueError("граница или статус")
    return orders,events

def verify(rows,cut):
    if sorted(rows)!=reference(cut):
        raise ValueError("расхождение с контрольными строками")

def run(db, cut, partial=False, broken=False, interrupt=False):
    orders,events=validate(cut,broken)
    db.execute("""CREATE TABLE IF NOT EXISTS daily
        (day TEXT PRIMARY KEY, orders INTEGER, paid INTEGER, sales INTEGER)""")
    db.execute("CREATE TABLE IF NOT EXISTS current_cut (id INTEGER PRIMARY KEY, cut TEXT)")
    old=db.execute("SELECT cut FROM current_cut WHERE id=1").fetchone()
    if old and old[0]>cut:
        raise ValueError("запрещено заменять свежий срез старым")
    # В примере одна запись состояния на номер. Метки событий проверены на уникальность.
    latest={}
    for i,s,t in sorted(events,key=lambda e:e[2]):
        latest[i]=s
    grouped={}
    for i,day,price in orders:
        line=grouped.setdefault(day,[0,0,0])
        line[0]+=1
        if latest[i]=="paid":
            line[1]+=1
            line[2]+=price
    result=sorted((d,*v) for d,v in grouped.items())
    verify(result,cut)
    old_rows=set(db.execute("SELECT * FROM daily"))
    changes=[r for r in result if not partial or r not in old_rows]
    with db:
        if not partial:
            db.execute("DELETE FROM daily")
        db.executemany("INSERT OR REPLACE INTO daily VALUES (?,?,?,?)",changes)
        if interrupt:
            raise RuntimeError("остановка до подтверждения")
        verify(list(db.execute("SELECT * FROM daily")),cut)
        db.execute("INSERT OR REPLACE INTO current_cut VALUES (1,?)",(cut,))
    return [r[0] for r in changes]

def visible(db):
    return list(db.execute("SELECT * FROM daily ORDER BY day"))
