import argparse
import logging
import sys
from datetime import date
from pathlib import Path
from daily import calculate

logging.basicConfig(level=logging.INFO, stream=sys.stdout,
                    format="%(levelname)s %(message)s")
parser = argparse.ArgumentParser(description="Сумма оплаченных заказов")
parser.add_argument("--day", type=date.fromisoformat, default=date(2026, 3, 8))
parser.add_argument("--input", type=Path, default=Path(__file__).with_name("days.csv"))
parser.add_argument("--out", type=Path)
args = parser.parse_args()
try:
    rows, total = calculate(args.input, args.day)
    if len(sys.argv) == 1:
        assert (rows, total) == (3, 6500)
    if args.out:
        if args.out.resolve() == args.input.resolve():
            raise ValueError("выход совпал со входом")
        args.out.write_text(f"day,rows,total\n{args.day},{rows},{total}\n", encoding="utf8")
    logging.info("день=%s строк=%s сумма=%s", args.day, rows, total)
except (ValueError, OSError) as error:
    reason = str(error) if type(error) is ValueError else type(error).__name__
    logging.error("день=%s причина=%s", args.day, reason)
    sys.exit(1)
