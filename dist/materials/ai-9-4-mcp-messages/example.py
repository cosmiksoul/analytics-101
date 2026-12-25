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

print(*replay("Чат", {"P-81", "P-82"}))
