"""Собирает автономные примеры и Markdown модуля TEAM. Не пересоздаёт чужие архивы."""
import json
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

from material_license import add_license

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist/materials"


def run(*cmd):
    return subprocess.run(cmd, check=True, cwd=ROOT, stdout=subprocess.PIPE, encoding="utf-8").stdout


def main():
    course = json.loads((ROOT / "engine/course.json").read_text("utf8"))
    module = next(b for b in course["blocks"] if b["key"] == "team")
    lessons = {p["id"]: p["file"] for t in module["topics"] for p in t["pages"] if p.get("file")}
    if sys.argv[1:]:
        unknown = set(sys.argv[1:]).difference(lessons)
        if unknown:
            raise SystemExit("Неизвестные уроки TEAM: " + ", ".join(sorted(unknown)))
        lessons = {pid: lessons[pid] for pid in dict.fromkeys(sys.argv[1:])}
    index_file = OUT / "index.json"
    index = json.loads(index_file.read_text("utf8"))
    run(sys.executable, "build.py", *lessons)
    for pid, slug in lessons.items():
        description = dict(json.loads(run("node", "tools/extract_page.js", pid, "materials")))
        source = ROOT / "pages" / pid / "materials"
        dest = OUT / slug
        dest.mkdir(exist_ok=True)
        for file in source.iterdir():
            if file.is_file() and file.name != "build.py":
                shutil.copyfile(file, dest / file.name)
        add_license(dest)
        markdown = dest / (slug + ".md")
        run("node", "tools/export_md.js", (ROOT / "dist/standalone" / (slug + ".html")).as_posix(), str(markdown))
        if markdown.stat().st_size < 9500 or not set(description) <= {f.name for f in dest.iterdir()}:
            raise ValueError(f"{pid}: проверьте экспорт и список материалов")
        description[markdown.name] = "Урок в формате Markdown"
        description["LICENSE.txt"] = "Условия использования"
        archive = OUT / (slug + ".zip")
        files = []
        with zipfile.ZipFile(archive, "w") as bundle:
            for file in sorted(dest.iterdir()):
                name = file.name
                if name not in description:
                    raise ValueError(f"{pid}: не описан файл {name}")
                bundle.writestr(zipfile.ZipInfo(slug + "/" + name), file.read_bytes(),
                                compress_type=zipfile.ZIP_DEFLATED)
                files.append(dict(path=f"materials/{slug}/{name}", name=name,
                                  bytes=file.stat().st_size, about=description[name]))
        index["pages"][pid] = dict(file=slug, zip=f"materials/{slug}.zip",
                                   zipBytes=archive.stat().st_size, files=files, shared=[])
        print(pid, len(files), "файлов")
    index_file.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", "utf8")
    print(run(sys.executable, "build.py", *lessons))


if __name__ == "__main__":
    main()
