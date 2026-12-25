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

for key in ["p5", "p4", "p9"]:
    print(verify("lift-3.html#" + key, "Подъём бесплатный"))
