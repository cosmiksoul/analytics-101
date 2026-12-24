from pathlib import Path
from secrets import token_urlsafe

path = Path(__file__).with_name("db.pass")
with path.open("x", encoding="ascii") as f:
    f.write(token_urlsafe(32))
path.chmod(0o600)
print("Локальный файл db.pass создан. Не добавляйте его в репозиторий.")
