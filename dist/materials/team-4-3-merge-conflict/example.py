"""Проверка SQL в памяти и необязательное локальное слияние."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os
import subprocess
import sqlite3

HERE = Path(__file__).resolve().parent


def read(name):
    return (HERE / name).read_text(encoding="utf-8")


def git(folder, *args, check=True):
    # Не наследуем переменные Git и пользовательскую конфигурацию.
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1",
               GIT_TERMINAL_PROMPT="0", GIT_AUTHOR_NAME="Учебный аналитик",
               GIT_AUTHOR_EMAIL="student@example.invalid",
               GIT_COMMITTER_NAME="Учебный аналитик",
               GIT_COMMITTER_EMAIL="student@example.invalid")
    result = subprocess.run(["git", *args], cwd=folder, env=env, check=check,
                            capture_output=True, text=True, encoding="utf-8")
    return result.stdout


def prepare(folder, sql):
    git(folder, "init", "--initial-branch=main")
    assert (folder / ".git").is_dir()
    (folder / "report.sql").write_text(sql, encoding="utf-8")
    git(folder, "add", "report.sql")
    git(folder, "commit", "-m", "Исходный отчёт")
    git(folder, "switch", "-c", "by-hour")


def original(sql):
    return sql.replace("strftime('%H', ticket_at) AS hour,\n       ", "").replace(" GROUP BY hour", "")
import csv
import sys


def run(query, end):
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE visits (visit_id TEXT, point_id TEXT, ticket_at TEXT, closed_at TEXT)")
    with (HERE / "visits.csv").open(encoding="utf-8", newline="") as file:
        db.executemany("INSERT INTO visits VALUES (:visit_id,:point_id,:ticket_at,:closed_at)", csv.DictReader(file))
    return db.execute(query, {"start": "2026-05-18 18:00", "end": "2026-05-18 " + end}).fetchall()


def verify(sql):
    one, two = run(sql, "19:00"), run(sql, "20:00")
    assert one == [("18", 1, 63)]
    assert sorted(two) == [("18", 1, 63), ("19", 1, 9)]
    print("Один час:", one)
    print("Два часа:", two)


def merge(folder, sql):
    ours = sql.replace("ticket_at >= :start AND ticket_at < :end", "ticket_at BETWEEN :start AND :end")
    prepare(folder, original(ours))
    query = folder / "report.sql"
    query.write_text(ours, encoding="utf-8")
    git(folder, "add", "report.sql")
    git(folder, "commit", "-m", "Добавить группировку по часу")
    git(folder, "switch", "main")
    query.write_text(original(sql), encoding="utf-8")
    git(folder, "add", "report.sql")
    git(folder, "commit", "-m", "Исключить верхнюю границу")
    git(folder, "switch", "by-hour")
    print(git(folder, "merge", "main", check=False))
    conflict = query.read_text(encoding="utf-8")
    assert "<<<<<<<" in conflict and ">>>>>>>" in conflict
    print(conflict)
    print("До исправления:", run(ours, "19:00"))
    query.write_text(sql, encoding="utf-8")
    verify(query.read_text(encoding="utf-8"))
    git(folder, "add", "report.sql")
    git(folder, "commit", "-m", "Сохранить границу Нины и разбивку по часу")
    print(git(folder, "log", "--oneline", "--graph", "--all"))


if __name__ == "__main__":
    sql = read("report.sql")
    verify(sql)
    if "--git" in sys.argv:
        with TemporaryDirectory(prefix="team-4-3-") as directory:
            merge(Path(directory), sql)
