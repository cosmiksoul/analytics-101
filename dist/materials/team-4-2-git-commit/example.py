"""Временный учебный репозиторий. Передачи на сервер нет."""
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


def verify(sql):
    db = sqlite3.connect(":memory:")
    db.executescript(read("check.sql"))
    result = db.execute(sql, {"start": "2026-05-14 18:00", "end": "2026-05-14 20:00"}).fetchall()
    expected = db.execute("SELECT * FROM expected ORDER BY hour").fetchall()
    assert sorted(result) == expected
    print("Проверка по часам:", result)


def run(folder):
    sql = read("report.sql").strip()
    prepare(folder, original(sql))
    query = folder / "report.sql"
    query.write_text(sql, encoding="utf-8")
    (folder / "check.sql").write_text(read("check.sql"), encoding="utf-8")
    (folder / "visits.csv").write_text("visit_id\nР1\n", encoding="utf-8")
    git(folder, "add", "report.sql", "check.sql", "visits.csv")
    git(folder, "restore", "--staged", "--", "visits.csv")
    assert (folder / "visits.csv").exists()
    final = sql.removesuffix(";") + "\nORDER BY hour;"
    query.write_text(final, encoding="utf-8")
    print("Рабочая правка:\n", git(folder, "diff"))
    print("Подготовленный снимок:\n", git(folder, "diff", "--staged"))
    assert "+ORDER BY hour;" in git(folder, "diff")
    assert "ORDER BY hour" not in git(folder, "diff", "--staged")
    git(folder, "add", "report.sql")
    assert not git(folder, "diff")
    assert sorted(git(folder, "diff", "--staged", "--name-only").splitlines()) == ["check.sql", "report.sql"]
    verify(git(folder, "show", ":report.sql"))
    git(folder, "commit", "-m", "Разбить визиты по часу талона для сравнения смен")
    assert git(folder, "status", "--short").strip() == "?? visits.csv"
    print(git(folder, "show", "--stat", "HEAD"))
    print("CSV остался в рабочей папке. В коммите только запрос и проверка.")


if __name__ == "__main__":
    with TemporaryDirectory(prefix="team-4-2-") as directory:
        run(Path(directory))
