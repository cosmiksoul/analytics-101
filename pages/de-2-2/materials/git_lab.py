import os
import subprocess as sp
import sys
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    repo = Path(tmp)
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    env.update(GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
    def run(*cmd):
        return sp.check_output(cmd, cwd=repo, env=env, text=True).strip()
    def git(*args):
        return run("git", *args)
    def value():
        return int(run(sys.executable, "-B", "-c",
            "from sales import total; print(total([('cancelled',2860),('paid',4460),('paid',2040)]))"))
    git("init","-q","-b","main")
    git("config","user.name","Course")
    git("config","user.email","course@example.invalid")
    git("config","core.autocrlf","false")
    sales = repo/"sales.py"
    original = "def total(rows):\n    return sum(amount for status, amount in rows)\n"
    sales.write_text(original, encoding="utf8")
    (repo/".gitignore").write_text("orders.csv\n__pycache__/\n", encoding="utf8")
    (repo/"orders.csv").write_text("ignored\n", encoding="utf8")
    git("add","sales.py",".gitignore")
    git("commit","-qm","Initial sum")
    print("main",value())
    assert value()==9360
    git("switch","-qc","fix/paid")
    sales.write_text(original.replace("in rows)",'in rows if status == "paid")'),encoding="utf8")
    (repo/"check.py").write_bytes(Path(__file__).with_name("check.py").read_bytes())
    print(git("status","--short"),git("diff"),sep="\n")
    git("add","sales.py")
    assert git("diff","--cached","--name-only")=="sales.py"
    git("add","check.py")
    assert set(git("diff","--cached","--name-only").splitlines())=={"check.py","sales.py"}
    git("commit","-qm","Only paid")
    print(git("diff","main...HEAD"))
    run(sys.executable,"-B","check.py")
    assert value()==6500 and not git("status","--short")
    print("fix/paid",value())
    git("revert","--no-edit","HEAD")
    assert value()==9360 and not (repo/"check.py").exists()
    print("revert",value())
