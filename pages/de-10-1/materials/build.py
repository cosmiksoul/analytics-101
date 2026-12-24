"""Материалы страницы. Запуск из корня проекта через tools/build_materials.py."""

def build(m):
    m.versions = "Пример example.py проверен на Python 3.11."
    m.extra = "В распакованной папке выполните `python example.py`. В файле practice.md есть задание и решение. Для дополнительных файлов смотрите условия в разделе «Код» урока."
    m.put('example.py',m.page_code('example'))
    for name, _ in m.listed:
        if name != 'example.py' and name != m.stem+'.md':
            m.take(name)
    m.run(['python','-B','example.py'],expect=m.page_out('example'))
