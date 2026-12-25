"""Учебный обработчик. Один процесс и одна копия журнала в памяти.
Для диалога запустите python service.py. Допустим только учебный набор данных.
"""
from pathlib import Path
import json
import re
from collections import Counter
from math import sqrt

ROOT = Path(__file__).resolve().parent


def read(name):
    return json.loads((ROOT / (name + ".json")).read_text(encoding="utf-8"))


def encode(text):
    """Частоты троек символов внутри слов, вместе с границами."""
    result = Counter()
    for word in re.findall("[а-яё]+", text.lower().replace("ё", "е")):
        s = "^" + word + "$"
        result.update(s[i:i+3] for i in range(len(s) - 2))
    norm = sqrt(sum(x*x for x in result.values())) or 1
    return {k: v / norm for k, v in result.items()}


def train(samples):
    # Обучение методом ближайшего соседа состоит в сохранении размеченных векторов.
    return [(encode(row["text"]), row["intent"]) for row in samples]


def classify(q, examples):
    v = encode(q)
    ranks = {}
    for u, label in examples:
        score = sum(z * u.get(k, 0) for k, z in sorted(v.items()))
        ranks[label] = max(score, ranks.get(label, 0))
    (intent, best), (_, second) = sorted(ranks.items(), key=lambda p: -p[1])[:2]
    message = f"сходство {best:.3f}, отрыв {best-second:.3f}"
    return (intent if best >= .36 and best-second >= .07 else "ask"), message


def direct(q):
    terms = {"показали": "shown", "ехала": "actual",
             "хранения": "rule", "перенести": "move"}
    words = set(re.findall("[а-яё]+", q.lower()))
    labels = [v for k, v in terms.items() if k in words]
    return (labels[0] if len(labels) == 1 else "ask"), "словарь"


class Desk:
    def __init__(self, mode="model"):
        if mode not in ("base", "model"):
            raise ValueError(mode)
        self.mode = mode
        self.orders = read("orders")
        self.examples = train(read("train")) if mode == "model" else []
        self.policies = read("rules")
        self.done = {}
        self.changes = []
        self.ready = True
        self.copies = True

    def serve(self, request, session):
        """request содержит слова и номер заказа. session задаёт учебный стенд.
        Клиенту возвращается только public. Остальные поля остаются в проверке.
        Вне упражнения сессию и подтверждение должен устанавливать доверенный сервер.
        """
        number = request["order"]
        q = request["text"]
        uid = session["user"]
        allowed = session.get("orders", [])
        now = session["at"]
        ms, price = 100, 1
        trail = [self.mode, "учебная версия 1"]
        origin = None

        def finish(kind, value=None, text=None):
            defaults = {
                "ask": "Уточните, пожалуйста, о каком сроке идёт речь.",
                "denied": "Для проверки заказа нужен подтверждённый доступ.",
                "human": "Сейчас подтвердить это не могу. Нужна проверка оператора.",
                "confirm": "Подтвердите выбранный интервал в форме заказа.",
                "check": "Статус изменения нужно сверить. Пока не повторяйте заявку.",
            }
            return dict(public={"kind": kind, "value": value,
                                "text": text or defaults[kind]},
                        trace=trail[:], source=origin, ms=ms, cost=price)

        if number not in allowed:
            trail.append("доступ закрыт")
            return finish("denied")
        trail.append("доступ проверен")
        if self.mode == "model":
            intent, why = classify(q, self.examples)
            ms += 170
            price += 1
        else:
            intent, why = direct(q)
        trail.extend([why, intent])
        if intent == "ask":
            return finish("ask")
        if intent == "rule":
            ms += 80
            policies = [p for p in self.policies if p["from"] <= now < p["to"]]
            if not self.copies or len(policies) != 1:
                return finish("human")
            p = policies[0]
            origin = p["id"]
            trail.append(origin)
            return finish("rule", p["days"], p["text"])

        if not self.ready:
            return finish("human")
        ms += 130
        order = self.orders.get(number)
        if not order or order["id"] != number or order["user"] != uid:
            return finish("human")
        if intent in ("shown", "actual"):
            rows = [e for e in order["events"] if e["type"] == intent
                    and e["order"] == number and e["at"] <= now]
            if len(rows) != 1 or type(rows[0]["minutes"]) is not int or rows[0]["minutes"] < 0:
                return finish("human")
            event = rows[0]
            origin = event["ref"]
            trail.append(origin)
            value = event["minutes"]
            phrase = "При оформлении показали" if intent == "shown" else "Доставка заняла"
            return finish(intent, value, f"{phrase} {value} мин.")

        # Модель не задаёт операцию. Отдельная форма задаёт намерение и параметры.
        slot = request.get("slot")
        token = session.get("confirmed")
        if intent != "move" or slot not in ("18–20", "20–22") or not token:
            return finish("confirm")
        args = [uid, number, slot]
        if token.get("args") != args or not token.get("id"):
            return finish("confirm")
        key = token["id"]
        if key in self.done:
            old_args, receipt = self.done[key]
            if old_args != args:
                return finish("check")
            trail.append("найдена квитанция")
        else:
            if now >= token["expires"] or order["state"] != "open":
                return finish("human")
            if any(row[1] == number for row in self.changes):
                return finish("check")
            receipt = "K" + str(len(self.changes) + 1)
            self.changes.append(args)
            self.done[key] = (args, receipt)
            trail.append("одна запись")
        origin = receipt
        return finish("move", slot, f"Перенос на {slot} принят. Квитанция {receipt}.")


if __name__ == "__main__":
    desk = Desk()
    # Консоль привязана к одному учебному покупателю. Запись отключена.
    user = {"user": "U", "orders": ["71", "72"], "at": "12:20"}
    while True:
        try:
            q = input("Вопрос по заказу 71 (Enter для выхода) > ").strip()
        except EOFError:
            break
        if not q:
            break
        res = desk.serve({"text": q, "order": "71"}, user)
        print(res["public"]["text"])
        print("Разбор", res["trace"], res["source"])
