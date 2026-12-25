from xml.etree import ElementTree as ET

docs = {name: ET.parse(name) for name in ["lift-2.html", "lift-3.html"]}

def verify(link, quote):
    name, _, anchor = link.partition("#")
    if name not in docs:
        return "Файл отсутствует"
    for part in docs[name].iter("section"):
        if part.get("id") == anchor:
            return (name == "lift-3.html", quote in part.findtext("p"),
                    part.findtext("h2"), part.findtext("p"))
    return "Пункт отсутствует"

for link in ["lift-2.html#p4", "lift-3.html#p5",
             "lift-3.html#p4", "lift-3.html#p6"]:
    print(link, verify(link, "Подъём бесплатный"))

# В lift-3.html#p4 совпало всё до проверки этажа. Четвёртый этаж выходит за предел трёх. В остальных случаях мешают старая редакция, чужой тариф или отсутствующий пункт. Цену на четвёртом этаже по этой памятке определить нельзя.
