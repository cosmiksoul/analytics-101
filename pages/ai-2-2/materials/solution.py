import json
schema = {
    "type": "object",
    "required": ["decision", "minutes", "source"],
    "properties": {"decision": {"const": "уточнить"},
                   "minutes": {"type": "null"}, "source": {"type": "null"}},
    "additionalProperties": False,
}
def valid(row):
    if type(row) is not dict or set(row) != set(schema["required"]):
        return False
    for key, rule in schema["properties"].items():
        if "const" in rule and row[key] != rule["const"]:
            return False
        if rule.get("type") == "null" and row[key] is not None:
            return False
    return True

with open("cards.jsonl", encoding="utf-8") as f:
    first = json.loads(f.readlines()[2])
for row in [first, dict(decision="уточнить", minutes=None), dict(first, minutes=25)]:
    print(valid(row))


# Проверку пройдёт только первый объект. Во втором нет ключа source, хотя он входит в список обязательных ключей required. В третьем ключ minutes есть, но при решении «уточнить» вместо числа 25 должно стоять null. В решении схема записана словарём, а функция проверяет оба условия.
