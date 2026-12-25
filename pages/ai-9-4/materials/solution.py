import json

with open("exchange.json", encoding="utf-8") as file:
    listing, catalog, request, reply = json.load(file)

def replay(client, allowed):
    assert listing["method"] == "tools/list"
    assert catalog["id"] == listing["id"]
    tool = catalog["result"]["tools"][0]
    params = request["params"]
    assert request["method"] == "tools/call"
    assert tool["name"] == params["name"]
    args = params["arguments"]
    assert set(args) == set(tool["inputSchema"]["required"])
    parcel = args["parcel_id"]
    assert isinstance(parcel, str)
    if parcel not in allowed:
        return client, "Вне области доступа"
    assert reply["id"] == request["id"]
    result = reply["result"]
    assert not result.get("isError")
    item, = result["content"]
    assert item["type"] == "text"
    return client, parcel, item["text"]

for allowed in ({"P-81", "P-83"}, {"P-83"}):
    print(*replay("Стойка", allowed))

# Стойка сначала прочитает «P-81 В пути», затем получит отказ. Обе попытки используют один файл. Изменилась только разрешённая область клиента. Проверка на копии иллюстрирует решение о показе. На работающем сервере полномочия проверяют до выдачи записи.
